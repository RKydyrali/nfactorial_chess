"use node";

import Stripe from "stripe";
import { v } from "convex/values";
import { action, internalAction, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";

export const createCheckoutSession = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    const stripe = getStripe();
    const priceId = requiredEnv("STRIPE_SUBSCRIPTION_PRICE_ID");
    const siteUrl = process.env.SITE_URL ?? "http://localhost:5173";
    const existing = await ctx.runQuery(
      internal.billingModel.getSubscriptionByUser,
      { userId: identity.tokenIdentifier },
    );
    const customerId =
      existing?.stripeCustomerId ??
      (
        await stripe.customers.create({
          email: identity.email,
          name: identity.name ?? identity.nickname ?? undefined,
          metadata: { userId: identity.tokenIdentifier },
        })
      ).id;

    await ctx.runMutation(internal.billingModel.upsertSubscription, {
      userId: identity.tokenIdentifier,
      stripeCustomerId: customerId,
      stripeSubscriptionId: existing?.stripeSubscriptionId,
      status: existing?.status ?? "incomplete",
      currentPeriodEnd: existing?.currentPeriodEnd,
    });

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${siteUrl}/billing?checkout=success`,
      cancel_url: `${siteUrl}/billing?checkout=cancelled`,
      metadata: { userId: identity.tokenIdentifier },
      subscription_data: {
        metadata: { userId: identity.tokenIdentifier },
      },
    });

    return { url: session.url };
  },
});

export const createBillingPortalSession = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    const existing = await ctx.runQuery(
      internal.billingModel.getSubscriptionByUser,
      { userId: identity.tokenIdentifier },
    );
    if (existing === null) {
      throw new Error("No Stripe customer exists for this account.");
    }
    const siteUrl = process.env.SITE_URL ?? "http://localhost:5173";
    const portal = await getStripe().billingPortal.sessions.create({
      customer: existing.stripeCustomerId,
      return_url: `${siteUrl}/billing`,
    });
    return { url: portal.url };
  },
});

export const handleStripeWebhook = internalAction({
  args: { body: v.string(), signature: v.string() },
  handler: async (ctx, args) => {
    const stripe = getStripe();
    const event = await stripe.webhooks.constructEventAsync(
      args.body,
      args.signature,
      requiredEnv("STRIPE_WEBHOOK_SECRET"),
    );

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      if (
        userId !== undefined &&
        typeof session.customer === "string" &&
        typeof session.subscription === "string"
      ) {
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription,
        );
        await syncSubscription(ctx, userId, session.customer, subscription);
      }
    }

    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;
      const existing = await ctx.runQuery(
        internal.billingModel.getSubscriptionByCustomer,
        { stripeCustomerId: customerId },
      );
      const userId = subscription.metadata.userId ?? existing?.userId;
      if (userId !== undefined) {
        await syncSubscription(ctx, userId, customerId, subscription);
      }
    }

    return { received: true };
  },
});

async function syncSubscription(
  ctx: ActionCtx,
  userId: string,
  customerId: string,
  subscription: Stripe.Subscription,
) {
  const period = subscription as unknown as { current_period_end?: number | null };
  await ctx.runMutation(internal.billingModel.upsertSubscription, {
    userId,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
    status: subscription.status,
    currentPeriodEnd:
      period.current_period_end === undefined || period.current_period_end === null
        ? undefined
        : period.current_period_end * 1000,
  });
}

function getStripe() {
  return new Stripe(requiredEnv("STRIPE_SECRET_KEY"));
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (value === undefined || value.trim() === "") {
    throw new Error(`${name} is required.`);
  }
  return value;
}

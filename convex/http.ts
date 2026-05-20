import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/stripe-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const signature = request.headers.get("stripe-signature");
    if (signature === null) {
      return new Response("Missing stripe-signature header.", { status: 400 });
    }

    try {
      await ctx.runAction(internal.billing.handleStripeWebhook, {
        body: await request.text(),
        signature,
      });
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      return new Response(
        error instanceof Error ? error.message : "Webhook failed.",
        { status: 400 },
      );
    }
  }),
});

export default http;

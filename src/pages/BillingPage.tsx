import { SignInButton, useAuth } from "@clerk/react";
import { useAction, useQuery } from "convex/react";
import { CreditCard, Upload } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import { MainPageButton } from "../components/MainPageButton";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { getErrorMessage } from "../lib/utils";

export function BillingPage() {
  const { isSignedIn } = useAuth();
  const subscription = useQuery(api.billingModel.getMySubscription, {});
  const createCheckout = useAction(api.billing.createCheckoutSession);
  const createPortal = useAction(api.billing.createBillingPortalSession);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const active = subscription?.status === "active" || subscription?.status === "trialing";

  async function redirectToCheckout() {
    try {
      const result = await createCheckout({});
      if (result.url !== null) {
        window.location.href = result.url;
      }
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function redirectToPortal() {
    try {
      const result = await createPortal({});
      window.location.href = result.url;
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
            Subscription
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-50">Billing</h1>
          <p className="mt-3 max-w-2xl text-slate-400">
            Subscription unlocks custom figure uploads. Gameplay, bots, XP, and ranked city leaderboards stay open.
          </p>
        </div>
        <MainPageButton showLabel />
      </div>

      <GlassCard className="p-5">
        {!isSignedIn ? (
          <div className="grid gap-4">
            <p className="text-slate-300">Sign in to manage billing.</p>
            <SignInButton mode="modal">
              <Button className="w-fit">Sign in</Button>
            </SignInButton>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="mb-3 flex size-12 items-center justify-center rounded-md border border-amber-200/25 bg-amber-200/10">
                <CreditCard className="size-6 text-amber-200" />
              </div>
              <p className="text-sm text-slate-500">Current status</p>
              <p className="mt-1 text-2xl font-semibold capitalize text-slate-50">
                {subscription?.status ?? "not subscribed"}
              </p>
              <p className="mt-2 text-sm text-slate-400">
                {active ? "Custom figure uploads are enabled." : "Subscribe to upload custom figure art."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={<CreditCard className="size-4" />} onClick={redirectToCheckout}>
                Subscribe
              </Button>
              <Button onClick={redirectToPortal} variant="secondary">
                Manage
              </Button>
              <Button icon={<Upload className="size-4" />} variant="ghost">
                <Link to="/uploads">Uploads</Link>
              </Button>
            </div>
          </div>
        )}
        {toast !== null && (
          <p className={`mt-4 rounded-md border p-3 text-sm ${
            toast.isError
              ? "border-rose-300/20 bg-rose-300/10 text-rose-100"
              : "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
          }`}>
            {toast.text}
          </p>
        )}
      </GlassCard>
    </div>
  );
}

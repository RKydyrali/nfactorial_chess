import { SignInButton, useAuth } from "@clerk/react";
import { useMutation, useQuery } from "convex/react";
import { Badge, Trophy } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { profileFrameAccessState } from "../../convex/lib/profileFrames";
import { MainPageButton } from "../components/MainPageButton";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { Field } from "../components/ui/Field";
import { getErrorMessage } from "../lib/utils";

export function ProfilePage() {
  const { isSignedIn } = useAuth();
  const snapshot = useQuery(api.profiles.getMyProfile, {});
  const updateProfile = useMutation(api.profiles.updateMyProfile);
  const buyFrame = useMutation(api.profiles.buyProfileFrame);
  const ensureFrameCatalog = useMutation(api.profiles.ensureStarterProfileFrameCatalog);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const [city, setCity] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) {
      return;
    }
    void ensureFrameCatalog({}).catch((caught) => {
      setToast({ text: getErrorMessage(caught), isError: true });
    });
  }, [ensureFrameCatalog, isSignedIn]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await updateProfile({
        username: String(form.get("username") ?? ""),
        city: city ?? snapshot?.profile?.city ?? "Almaty",
      });
      setToast({ text: "Profile saved.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function handleBuyFrame(frameId: Id<"profileFrames">) {
    try {
      await buyFrame({ frameId });
      setToast({ text: "Frame selected.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex justify-end">
          <MainPageButton showLabel />
        </div>
        <GlassCard className="p-6">
          <p className="mb-4 text-slate-300">Sign in to view profile progression.</p>
          <SignInButton mode="modal">
            <Button>Sign in</Button>
          </SignInButton>
        </GlassCard>
      </div>
    );
  }

  const profile = snapshot?.profile;
  const selectedCity = city ?? profile?.city ?? "Almaty";
  const purchasedFrameIds = (snapshot?.purchases ?? []).map((purchase) => purchase.frameId);
  const selectedFrameId = profile?.selectedFrameId;
  const profileXp = profile?.xp ?? 0;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
            Player profile
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-50">
            {profile?.username ?? "Profile"}
          </h1>
        </div>
        <MainPageButton showLabel />
      </div>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <GlassCard className="p-5">
          <form className="grid gap-4" onSubmit={handleSave}>
            <Field label="Username" name="username" defaultValue={profile?.username ?? ""} />
            <label className="grid gap-2 text-sm text-slate-200">
              <span className="font-medium">City</span>
              <select
                className="min-h-11 rounded-md border border-white/10 bg-slate-950/75 px-3 text-slate-50"
                onChange={(event) => setCity(event.target.value)}
                value={selectedCity}
              >
                {(snapshot?.cities ?? ["Almaty"]).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit">Save profile</Button>
          </form>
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

        <div className="grid gap-5">
          <div className="grid gap-3 md:grid-cols-4">
            <Stat label="Rating" value={String(profile?.rating ?? 1200)} />
            <Stat label="XP" value={String(profile?.xp ?? 0)} />
            <Stat label="Series wins" value={String(profile?.seriesWins ?? 0)} />
            <Stat label="Tournaments" value={`${profile?.tournamentsWon ?? 0}/${profile?.tournamentsPlayed ?? 0}`} />
          </div>

          <GlassCard className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-50">Profile frames</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Free starter styles and XP unlocks for tournament progress.
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {(snapshot?.frames ?? []).map((frame) => {
                const state = profileFrameAccessState({
                  frameId: frame._id,
                  selectedFrameId,
                  purchasedFrameIds,
                  costXp: frame.costXp,
                  profileXp,
                });
                const locked = state === "locked";
                const selected = state === "selected";
                const label = frameButtonLabel(state, frame.costXp, profileXp);

                return (
                  <div
                    className={`rounded-md border bg-white/[0.03] p-3 transition ${
                      selected
                        ? "border-amber-200/55"
                        : locked
                          ? "border-white/10 opacity-75"
                          : "border-cyan-200/20 hover:border-cyan-200/35"
                    }`}
                    key={frame._id}
                  >
                    <div className="mb-3 grid aspect-square place-items-center rounded-md bg-slate-950/45 p-4">
                      {frame.imageUrl !== undefined ? (
                        <img
                          alt={frame.frameName}
                          className="h-full w-full object-contain"
                          src={frame.imageUrl}
                        />
                      ) : (
                        <div className="size-24 rounded-full border border-cyan-200/25" />
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-100">{frame.frameName}</p>
                        <p className="text-sm text-slate-500">
                          {frame.costXp === 0 ? "Free" : `${frame.costXp} XP`}
                        </p>
                      </div>
                      {selected && (
                        <span className="rounded-full border border-amber-200/35 bg-amber-200/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-100">
                          Active
                        </span>
                      )}
                    </div>
                    <Button
                      className="mt-3 w-full"
                      disabled={locked || selected}
                      onClick={() => handleBuyFrame(frame._id)}
                      variant={locked ? "ghost" : "secondary"}
                    >
                      {label}
                    </Button>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="mb-4 text-xl font-semibold text-slate-50">Match history</h2>
            <div className="grid gap-2">
              {(snapshot?.history ?? []).length === 0 ? (
                <p className="text-sm text-slate-500">No saved matches yet.</p>
              ) : (
                snapshot?.history.map((item) => (
                  <div className="flex items-center justify-between rounded-md border border-white/10 px-3 py-2" key={item._id}>
                    <div>
                      <p className="text-sm font-semibold text-slate-100">
                        {item.result} vs {item.opponentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        Rating {item.ratingBefore} → {item.ratingAfter} · +{item.xpAwarded} XP
                      </p>
                    </div>
                    <Trophy className={item.result === "win" ? "size-4 text-amber-200" : "size-4 text-slate-500"} />
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

function frameButtonLabel(
  state: ReturnType<typeof profileFrameAccessState>,
  costXp: number,
  profileXp: number,
) {
  switch (state) {
    case "selected":
      return "Selected";
    case "owned":
      return "Select";
    case "free":
      return "Select free";
    case "available":
      return `Unlock ${costXp} XP`;
    case "locked":
      return `${costXp - profileXp} XP short`;
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <GlassCard className="p-4">
      <Badge className="mb-3 size-5 text-cyan-200" />
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-50">{value}</p>
    </GlassCard>
  );
}

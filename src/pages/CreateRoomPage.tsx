import { SignInButton, useAuth } from "@clerk/react";
import { useConvexAuth, useMutation } from "convex/react";
import { ArrowLeft, Dices, LockKeyhole, Swords, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { Field } from "../components/ui/Field";
import { getErrorMessage } from "../lib/utils";

const PLAYER_COUNTS = [2, 4, 6, 8, 10, 12, 16] as const;
const BEST_OF = [1, 3, 5] as const;

export function CreateRoomPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const {
    isAuthenticated: isConvexAuthenticated,
    isLoading: isConvexAuthLoading,
  } = useConvexAuth();
  const [clerkLoadTimedOut, setClerkLoadTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isLoaded) {
        setClerkLoadTimedOut(true);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [isLoaded]);
  const navigate = useNavigate();
  const createSession = useMutation(api.royale.createSession);
  const [maxPlayers, setMaxPlayers] = useState<(typeof PLAYER_COUNTS)[number]>(4);
  const [bestOf, setBestOf] = useState<(typeof BEST_OF)[number]>(3);
  const [startingBudget, setStartingBudget] = useState(12);
  const [inviteCode, setInviteCode] = useState(makeInviteCode());
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);

    try {
      if (!isConvexAuthenticated) {
        throw new Error(
          "Signed in to Clerk, but Convex authentication is not ready yet.",
        );
      }

      const result = await createSession({
        roomName: String(form.get("roomName")),
        inviteCode,
        maxPlayers,
        bestOf,
        startingBudget,
      });
      localStorage.setItem(`chess-royale:host:${result.sessionId}`, result.playerId);
      navigate(`/room/${result.sessionId}`);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url(/bg/lobby.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-[#0B1120]/80" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        {/* Top bar */}
        <div className="flex h-16 items-center px-4 sm:px-6">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
          >
            <ArrowLeft size={18} />
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-lg"
          >
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-amber-200/25 bg-amber-200/10">
                <Swords className="size-7 text-amber-200" />
              </div>
              <h1 className="text-3xl font-bold text-[#F1F5F9]">Create Room</h1>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Host a custom playoff with byes, bots, best-of series, and a one-game final.
              </p>
            </div>

            <GlassCard className="p-6">
              {!isLoaded ? (
                <div className="py-8 text-center">
                  <p className="text-slate-300">Loading sign-in state...</p>
                  {clerkLoadTimedOut && (
                    <div className="mt-4 rounded-md border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100">
                      <p className="font-semibold">Sign-in is taking longer than expected.</p>
                      <p className="mt-1">
                        This is usually caused by an ad blocker or privacy extension blocking Clerk.
                        Try disabling extensions for this page, or check the Network tab in DevTools.
                      </p>
                    </div>
                  )}
                </div>
              ) : !isSignedIn ? (
                <div className="grid gap-6 py-4">
                  <div className="text-center">
                    <LockKeyhole className="mx-auto mb-3 size-10 text-amber-200" />
                    <p className="text-lg font-semibold text-slate-100">Host sign in required</p>
                    <p className="mt-1 text-sm text-slate-400">
                      You need to sign in to create a Chess Royale room.
                    </p>
                  </div>
                  <SignInButton mode="modal">
                    <Button className="w-full">Sign in as host</Button>
                  </SignInButton>
                  <div className="text-center">
                    <Link to="/join" className="text-sm text-[#3B82F6] hover:underline">
                      Want to join a room instead?
                    </Link>
                  </div>
                </div>
              ) : isConvexAuthLoading ? (
                <div className="py-8 text-center">
                  <LockKeyhole className="mx-auto mb-3 size-8 text-cyan-200" />
                  <p className="text-slate-300">Connecting your sign-in to Convex...</p>
                </div>
              ) : !isConvexAuthenticated ? (
                <div className="py-4">
                  <LockKeyhole className="mx-auto mb-3 size-8 text-rose-200" />
                  <div className="rounded-md border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">
                    Clerk sign-in is active, but Convex has not accepted the auth
                    token yet. Refresh the page after Convex reloads.
                  </div>
                </div>
              ) : (
                <form className="grid gap-5" onSubmit={handleCreate}>
                  <Field label="Room name" name="roomName" defaultValue="Friday Playoff" />

                  <div className="grid gap-2">
                    <span className="text-sm font-medium text-slate-200">Max players</span>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                      {PLAYER_COUNTS.map((count) => (
                        <button
                          className={`rounded-md border px-3 py-3 text-sm font-semibold transition ${
                            maxPlayers === count
                              ? "border-amber-200/45 bg-amber-200/15 text-amber-100"
                              : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]"
                          }`}
                          key={count}
                          onClick={() => setMaxPlayers(count)}
                          type="button"
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <span className="text-sm font-medium text-slate-200">Series length</span>
                    <div className="grid grid-cols-3 gap-2">
                      {BEST_OF.map((count) => (
                        <button
                          className={`rounded-md border px-3 py-3 text-sm font-semibold transition ${
                            bestOf === count
                              ? "border-cyan-200/45 bg-cyan-200/15 text-cyan-100"
                              : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]"
                          }`}
                          key={count}
                          onClick={() => setBestOf(count)}
                          type="button"
                        >
                          Best of {count}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500">
                      Finals are always one game. Non-power-of-two rooms receive byes automatically.
                    </p>
                  </div>

                  <Field
                    label="Starting budget"
                    min={0}
                    name="startingBudget"
                    onChange={(event) => setStartingBudget(Number(event.target.value))}
                    type="number"
                    value={startingBudget}
                  />

                  <div className="grid gap-2">
                    <span className="text-sm font-medium text-slate-200">Invite code</span>
                    <div className="flex gap-2">
                      <input
                        className="min-h-11 flex-1 rounded-md border border-white/10 bg-[#151D2E] px-3 font-mono text-slate-50 outline-none transition placeholder:text-slate-500 focus:border-[#3B82F6]/50 focus:ring-2 focus:ring-[#3B82F6]/15"
                        onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                        value={inviteCode}
                      />
                      <Button
                        icon={<Dices className="size-4" />}
                        onClick={() => setInviteCode(makeInviteCode())}
                        variant="ghost"
                      >
                        Reroll
                      </Button>
                    </div>
                  </div>

                  {error !== null && (
                    <p className="rounded-md border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">
                      {error}
                    </p>
                  )}

                  <Button disabled={pending} icon={<Swords className="size-4" />} type="submit">
                    {pending ? "Creating..." : "Create session"}
                  </Button>
                </form>
              )}
            </GlassCard>

            <div className="mt-6 text-center">
              <Link
                to="/join"
                className="inline-flex items-center gap-2 text-sm text-[#64748B] transition-colors hover:text-[#94A3B8]"
              >
                <Users className="size-4" />
                Join an existing room
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function makeInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

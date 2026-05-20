import { useMutation } from "convex/react";
import { ArrowLeft, LogIn, Swords, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { Field } from "../components/ui/Field";
import {
  createGuestToken,
  normalizeInviteCode,
  readGuestCredentials,
  writeGuestCredentials,
} from "../lib/guestCredentials";
import { getErrorMessage } from "../lib/utils";

export function JoinRoomPage() {
  const navigate = useNavigate();
  const joinSession = useMutation(api.royale.joinSession);
  const rejoinSession = useMutation(api.royale.rejoinSession);
  const [inviteCode, setInviteCode] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = normalizeInviteCode(inviteCode);
    const saved = readGuestCredentials(localStorage, code);
    const guestToken = saved?.guestToken ?? createGuestToken();
    setError(null);
    setPending(true);

    try {
      const result =
        saved !== null
          ? await rejoinSession({
              inviteCode: code,
              playerId: saved.playerId as Id<"players">,
              guestToken: saved.guestToken,
            })
          : await joinSession({
              inviteCode: code,
              username: username.trim(),
              guestToken,
            });

      const resultSessionId = "session" in result ? result.session._id : result.sessionId;
      const resultPlayerId =
        "playerId" in result ? result.playerId : (result.player?._id as Id<"players">);
      const sessionId = saved?.sessionId ?? resultSessionId;
      const playerId = saved?.playerId ?? resultPlayerId;
      writeGuestCredentials(localStorage, code, {
        guestToken,
        playerId,
        sessionId,
        username: username.trim() || saved?.username || "Guest",
        createdAt: saved?.createdAt ?? Date.now(),
      });
      navigate(`/room/${sessionId}`);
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
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-cyan-200/25 bg-cyan-200/10">
                <UserPlus className="size-7 text-cyan-200" />
              </div>
              <h1 className="text-3xl font-bold text-[#F1F5F9]">Join Room</h1>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Enter an invite code to join a friend's playoff.
              </p>
            </div>

            <GlassCard className="p-6">
              <form className="grid gap-5" onSubmit={handleJoin}>
                <Field
                  autoComplete="off"
                  label="Invite code"
                  onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                  placeholder="ROYAL8"
                  value={inviteCode}
                />
                <Field
                  label="Your name"
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Astra"
                  value={username}
                />
                {error !== null && (
                  <p className="rounded-md border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">
                    {error}
                  </p>
                )}
                <Button
                  disabled={pending || inviteCode.trim().length < 4}
                  icon={<LogIn className="size-4" />}
                  type="submit"
                >
                  {pending ? "Joining..." : "Join room"}
                </Button>
              </form>
            </GlassCard>

            <div className="mt-6 text-center">
              <Link
                to="/create"
                className="inline-flex items-center gap-2 text-sm text-[#64748B] transition-colors hover:text-[#94A3B8]"
              >
                <Swords className="size-4" />
                Create your own room
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

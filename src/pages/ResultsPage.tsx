import { useQuery } from "convex/react";
import { ArrowLeft, Crown, Trophy } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { BracketView } from "../components/BracketView";
import { MainPageButton } from "../components/MainPageButton";
import { ProfileAvatar } from "../components/ProfileAvatar";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { getAvatarImage } from "../lib/utils";

export function ResultsPage() {
  const { sessionId } = useParams();
  const snapshot = useQuery(
    api.royale.getBracketSnapshot,
    sessionId === undefined ? "skip" : { sessionId: sessionId as Id<"sessions"> },
  );

  if (snapshot === undefined) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4">
        <div className="grid gap-4">
          <MainPageButton showLabel className="justify-self-center" />
          <GlassCard className="p-6 text-slate-300">Loading bracket</GlassCard>
        </div>
      </div>
    );
  }
  if (snapshot === null) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4">
        <div className="grid gap-4">
          <MainPageButton showLabel className="justify-self-center" />
          <GlassCard className="p-6 text-slate-300">Session not found</GlassCard>
        </div>
      </div>
    );
  }

  const eliminated = snapshot.players.filter((player) => player.isEliminated);
  const championAvatar = snapshot.champion ? avatarForPlayer(snapshot.champion.id) : 1;

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url(/bg/victory.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-[#0B1120]/88" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        {/* Top Bar */}
        <div className="flex h-16 items-center justify-between border-b border-[#1E293B] bg-[#0B1120]/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to={`/room/${snapshot.session._id}`}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
            >
              <ArrowLeft size={18} />
            </Link>
            <MainPageButton />
            <span className="hidden text-sm font-semibold text-[#F1F5F9] sm:block">Results</span>
          </div>
          <Button variant="secondary" className="text-xs sm:text-sm">
            <Link to={`/room/${snapshot.session._id}`}>Back to room →</Link>
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.22em] text-amber-200/80">
                Tournament results
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
                {snapshot.session.roomName}
              </h1>
            </div>

            <div className="mb-6 grid gap-3 sm:grid-cols-3">
              <GlassCard className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-200/25 bg-amber-200/10">
                  <Crown className="size-6 text-amber-200" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Champion</p>
                  <p className="text-xl font-bold text-slate-50">
                    {snapshot.champion?.username ?? "Undecided"}
                  </p>
                </div>
              </GlassCard>
              <GlassCard className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-200/25 bg-cyan-200/10">
                  <Trophy className="size-6 text-cyan-200" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Round</p>
                  <p className="text-xl font-bold text-slate-50">
                    {snapshot.session.currentRound}
                  </p>
                </div>
              </GlassCard>
              <GlassCard className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-200/25 bg-rose-200/10">
                  <span className="text-lg font-bold text-rose-200">{eliminated.length}</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Eliminated</p>
                  <p className="text-xl font-bold text-slate-50">
                    {eliminated.length} / {snapshot.players.length}
                  </p>
                </div>
              </GlassCard>
            </div>

            {snapshot.champion && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="mb-6"
              >
                <GlassCard className="overflow-hidden p-0">
                  <div className="flex flex-col items-center gap-5 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.15),transparent_70%)] p-8 sm:flex-row sm:justify-center">
                    <ProfileAvatar
                      src={getAvatarImage(championAvatar)}
                      alt={snapshot.champion.username}
                      frame={snapshot.champion.selectedFrame}
                      size="lg"
                      statusClassName="border-amber-200/30"
                    />
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-medium uppercase tracking-wider text-amber-200/80">
                        Champion
                      </p>
                      <p className="text-3xl font-bold text-slate-50">{snapshot.champion.username}</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Won the tournament in round {snapshot.session.currentRound}
                      </p>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            <BracketView
              matches={snapshot.matches}
              players={snapshot.players}
              rounds={snapshot.bracket?.rounds ?? []}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function avatarForPlayer(playerId: string): number {
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = playerId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 8 + 1;
}

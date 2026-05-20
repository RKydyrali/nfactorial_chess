import { useQuery } from "convex/react";
import { ArrowLeft, Crown, Trophy } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { BattleLog } from "../components/BattleLog";
import { ChessBoard } from "../components/ChessBoard";
import { MainPageButton } from "../components/MainPageButton";
import { ProfileAvatar } from "../components/ProfileAvatar";
import { RoomStatusBadge } from "../components/RoomStatusBadge";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { getAvatarImage } from "../lib/utils";

export function WatchMatchPage() {
  const { matchId } = useParams();
  const snapshot = useQuery(
    api.royale.getMatchSnapshot,
    matchId === undefined ? "skip" : { matchId: matchId as Id<"matches"> },
  );

  if (snapshot === undefined) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4">
        <div className="grid gap-4">
          <MainPageButton showLabel className="justify-self-center" />
          <GlassCard className="p-6 text-slate-300">Loading match</GlassCard>
        </div>
      </div>
    );
  }
  if (snapshot === null || snapshot.session === null) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4">
        <div className="grid gap-4">
          <MainPageButton showLabel className="justify-self-center" />
          <GlassCard className="p-6 text-slate-300">Match not found</GlassCard>
        </div>
      </div>
    );
  }

  const isFinished = snapshot.match.status === "finished" || snapshot.match.status === "forfeited";

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url(/bg/battle.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-[#0B1120]/88" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        {/* Top Bar */}
        <div className="flex h-14 items-center justify-between border-b border-[#1E293B] bg-[#0B1120]/80 px-4 backdrop-blur-xl sm:h-16 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to={`/room/${snapshot.match.sessionId}`}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
            >
              <ArrowLeft size={18} />
            </Link>
            <MainPageButton />
            <span className="hidden text-sm font-semibold text-[#F1F5F9] sm:block">Match</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold tracking-wider text-[#64748B]">
              ROUND {snapshot.match.roundNumber} · GAME {snapshot.match.gameNumber ?? 1} · SERIES{" "}
              {snapshot.match.whiteSeriesWins ?? 0}-{snapshot.match.blackSeriesWins ?? 0} / BEST OF{" "}
              {snapshot.match.bestOf ?? 1}
            </span>
            <RoomStatusBadge status={snapshot.match.status} />
          </div>
        </div>

        {/* Match Info Bar */}
        <div className="flex flex-wrap items-center justify-center gap-3 border-b border-[#1E293B] bg-[#0B1120]/60 px-4 py-3 backdrop-blur-md">
          <PlayerBadge player={snapshot.white} color="white" isWinner={snapshot.winner?.id === snapshot.white?.id} />
          <span className="text-xs font-mono-game font-bold text-[#64748B]">VS</span>
          <PlayerBadge player={snapshot.black} color="black" isWinner={snapshot.winner?.id === snapshot.black?.id} />
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Center - Board */}
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-4">
            <div className="w-full max-w-xl">
              <ChessBoard fen={snapshot.match.fen} />
            </div>

            {/* Move list */}
            <div className="mt-4 flex w-full max-w-xl gap-1.5 overflow-x-auto pb-2">
              {snapshot.match.moveHistory.length === 0 ? (
                <span className="text-xs text-[#64748B]">No moves yet...</span>
              ) : (
                snapshot.match.moveHistory.map((move, i) => (
                  <div
                    key={`${move}-${i}`}
                    className={`shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-mono-game ${
                      i === snapshot.match.moveHistory.length - 1
                        ? "border-[#3B82F6]/50 bg-[#3B82F6]/15 text-[#F1F5F9]"
                        : "border-[#1E293B] bg-[#151D2E] text-[#94A3B8]"
                    }`}
                  >
                    {Math.floor(i / 2) + 1}.{i % 2 === 0 ? "" : "..."}{move}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="hidden w-[300px] flex-col gap-4 overflow-y-auto border-l border-[#1E293B] bg-[#151D2E]/60 p-4 xl:flex">
            <BattleLog moves={snapshot.match.moveHistory} />

            {isFinished && snapshot.winner !== null && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
              >
                <GlassCard className="overflow-hidden p-0">
                  <div className="bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.15),transparent_70%)] p-5 text-center">
                    <Trophy className="mx-auto mb-2 size-7 text-amber-200" />
                    <p className="text-lg font-bold text-slate-50">
                      {snapshot.winner.username} wins
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {snapshot.match.resultReason?.replaceAll("_", " ") ?? "Match complete"}
                    </p>
                    <Button className="mt-4 w-full" variant="secondary">
                      <Link to={`/results/${snapshot.match.sessionId}`}>View bracket</Link>
                    </Button>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayerBadge({
  player,
  color,
  isWinner,
}: {
  player?: { username: string; id: string; selectedFrame?: { frameName: string; imageUrl?: string } } | null;
  color: "white" | "black";
  isWinner?: boolean;
}) {
  const avatarNum = useMemo(() => {
    if (!player) return 1;
    let hash = 0;
    for (let i = 0; i < player.id.length; i++) {
      hash = player.id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % 8 + 1;
  }, [player]);

  if (!player) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-[#1E293B] bg-[#0B1120]/50 px-3 py-1.5">
        <div className={`h-5 w-5 rounded-full border ${color === "white" ? "border-[#F1F5F9]" : "border-[#64748B]"}`} />
        <span className="text-xs text-slate-500">TBD</span>
      </div>
    );
  }

  return (
    <div
      className={`flex min-w-0 max-w-full items-center gap-2 rounded-full border px-3 py-1.5 ${
        isWinner
          ? "border-amber-200/30 bg-amber-200/10"
          : "border-[#1E293B] bg-[#0B1120]/50"
      }`}
    >
      <ProfileAvatar
        src={getAvatarImage(avatarNum)}
        alt={player.username}
        frame={player.selectedFrame}
        size="sm"
        statusClassName={color === "white" ? "border-[#F1F5F9]" : "border-[#64748B]"}
        className="-my-1"
      />
      <span className="min-w-0 text-sm font-semibold leading-tight text-slate-100 [overflow-wrap:anywhere]">
        {player.username}
      </span>
      {isWinner && <Crown className="size-3 text-amber-200" />}
    </div>
  );
}

import { useAction, useMutation, useQuery } from "convex/react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Bot, Crown, Eye, Play, ShoppingBag, Swords, Trophy, Wifi, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { CopyInviteCodeButton } from "../components/CopyInviteCodeButton";
import { MainPageButton } from "../components/MainPageButton";
import { ProfileAvatar } from "../components/ProfileAvatar";
import { ReconnectBanner } from "../components/ReconnectBanner";
import { RoomStatusBadge } from "../components/RoomStatusBadge";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { readGuestCredentials } from "../lib/guestCredentials";
import { getLiveMatchSummaries, type LiveMatchSummary } from "../lib/liveMatches";
import { getAvatarImage, getErrorMessage } from "../lib/utils";

export function LobbyPage() {
  const { sessionId } = useParams();
  const typedSessionId = sessionId as Id<"sessions">;
  const snapshot = useQuery(
    api.royale.getSessionSnapshot,
    sessionId === undefined ? "skip" : { sessionId: typedSessionId },
  );
  const startGame = useMutation(api.royale.startGame);
  const rejoinSession = useMutation(api.royale.rejoinSession);
  const addBotToSession = useAction(api.bots.addBotToSession);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const [botPending, setBotPending] = useState(false);
  const savedGuest =
    snapshot?.session.code === undefined
      ? null
      : readGuestCredentials(localStorage, snapshot.session.code);
  const storedHostPlayerId =
    sessionId === undefined ? null : localStorage.getItem(`chess-royale:host:${sessionId}`);
  const currentPlayerId = useMemo(() => {
    if (savedGuest !== null) {
      return savedGuest.playerId as Id<"players">;
    }
    return snapshot?.players.find(
      (player) => player.isHost && player.id === storedHostPlayerId,
    )?.id;
  }, [savedGuest, snapshot?.players, storedHostPlayerId]);
  const liveMatches = useMemo(
    () =>
      snapshot === undefined || snapshot === null
        ? []
        : getLiveMatchSummaries({
            matches: snapshot.matches,
            players: snapshot.players,
            currentPlayerId,
          }),
    [currentPlayerId, snapshot],
  );

  async function handleReconnect() {
    if (snapshot === undefined || snapshot === null || savedGuest === null) {
      return;
    }
    try {
      await rejoinSession({
        inviteCode: snapshot.session.code,
        playerId: savedGuest.playerId as Id<"players">,
        guestToken: savedGuest.guestToken,
      });
      setToast({ text: "Reconnected to saved guest seat.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function handleStart() {
    if (snapshot === undefined || snapshot === null) {
      return;
    }
    try {
      await startGame({ sessionId: snapshot.session._id });
      setToast({ text: "Game started. Players can enter setup.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function handleAddBot() {
    if (snapshot === undefined || snapshot === null) {
      return;
    }
    setBotPending(true);
    try {
      await addBotToSession({
        sessionId: snapshot.session._id,
        difficulty: "balanced",
      });
      setToast({ text: "AI opponent added to the room.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    } finally {
      setBotPending(false);
    }
  }

  if (snapshot === undefined) {
    return <LoadingState label="Loading lobby" />;
  }
  if (snapshot === null) {
    return <EmptyState label="Room not found" />;
  }

  const canStart = snapshot.session.status === "ready";
  const isInProgress = snapshot.session.status === "in_progress";
  const maxPlayers = snapshot.session.maxPlayers;
  const canAddBot =
    (snapshot.session.status === "waiting" || snapshot.session.status === "ready") &&
    snapshot.players.length < maxPlayers;
  const primaryLiveMatchId =
    liveMatches.find((match) => match.isOwnMatch)?.id ?? liveMatches[0]?.id;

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
      <div className="absolute inset-0 bg-[#0B1120]/88" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        {/* Top Bar */}
        <div className="flex h-16 items-center justify-between border-b border-[#1E293B] bg-[#0B1120]/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
            >
              <ArrowLeft size={18} />
            </Link>
            <span className="hidden text-sm font-semibold text-[#F1F5F9] sm:block">
              Chess Royale
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-game text-base font-bold text-[#F1F5F9] sm:text-xl">
              {snapshot.session.code}
            </span>
            <CopyInviteCodeButton code={snapshot.session.code} />
          </div>

          <div className="text-sm font-medium text-[#94A3B8]">
            {snapshot.players.length} / {maxPlayers}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
            {/* Left Column */}
            <div className="grid gap-6">
              {savedGuest !== null && (
                <ReconnectBanner onReconnect={handleReconnect} username={savedGuest.username} />
              )}
              {toast !== null && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-md border p-3 text-sm ${
                    toast.isError
                      ? "border-rose-300/20 bg-rose-300/10 text-rose-100"
                      : "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
                  }`}
                >
                  {toast.text}
                </motion.p>
              )}

              {/* Status Card */}
              <GlassCard className="p-5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-semibold text-slate-50">
                        {snapshot.session.roomName}
                      </h2>
                      <RoomStatusBadge status={snapshot.session.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-400">
                      Phase: {snapshot.session.currentPhase.replaceAll("_", " ")} · Round{" "}
                      {snapshot.session.currentRound} · Best of {snapshot.session.bestOf ?? 3} · Final best of 1
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!isInProgress && (
                      <Button
                        disabled={!canStart}
                        icon={<Play className="size-4" />}
                        onClick={handleStart}
                        className={canStart ? "animate-pulse-glow" : ""}
                      >
                        Start game
                      </Button>
                    )}
                    {!isInProgress && (
                      <Button
                        disabled={!canAddBot || botPending}
                        icon={<Bot className="size-4" />}
                        onClick={handleAddBot}
                        variant="secondary"
                      >
                        {botPending ? "Adding bot" : "Add bot"}
                      </Button>
                    )}
                    <Button icon={<ShoppingBag className="size-4" />} variant="secondary">
                      <Link to={`/shop/${snapshot.session._id}`}>Shop</Link>
                    </Button>
                    <Button icon={<Swords className="size-4" />} variant="secondary">
                      <Link to={`/setup/${snapshot.session._id}`}>Setup</Link>
                    </Button>
                    {primaryLiveMatchId !== undefined && (
                      <Button icon={<Eye className="size-4" />} variant="secondary">
                        <Link to={`/watch/${primaryLiveMatchId}`}>Watch live</Link>
                      </Button>
                    )}
                    <Button icon={<Trophy className="size-4" />} variant="ghost">
                      <Link to={`/results/${snapshot.session._id}`}>Results</Link>
                    </Button>
                  </div>
                </div>
              </GlassCard>

              {/* Player Grid */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <AnimatePresence>
                  {Array.from({ length: maxPlayers }).map((_, i) => {
                    const player = snapshot.players[i];
                    return (
                      <motion.div
                        key={player?.id || `empty-${i}`}
                        initial={player ? { scale: 0.8, opacity: 0 } : false}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ duration: 0.3, type: "spring", stiffness: 300 }}
                        className={`flex flex-col items-center justify-center rounded-xl border-2 p-5 sm:p-6 ${
                          player
                            ? "border-[#1E293B] bg-[#151D2E]/80"
                            : "border-dashed border-[#1E293B] bg-[#0B1120]/50"
                        }`}
                      >
                        {player ? (
                          <>
                            <div className="relative">
                              <ProfileAvatar
                                src={getAvatarImage(avatarForPlayer(player.id))}
                                alt={player.username}
                                frame={player.selectedFrame}
                                size="md"
                                statusClassName={
                                  player.isConnected
                                    ? "border-[#10B981]"
                                    : "border-[#EF4444]"
                                }
                              />
                              {player.isHost && (
                                <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#151D2E] ring-1 ring-[#1E293B]">
                                  <Crown size={12} className="text-[#F59E0B]" />
                                </div>
                              )}
                              {player.isBot && (
                                <div className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#151D2E] ring-1 ring-[#1E293B]">
                                  <Bot size={12} className="text-violet-200" />
                                </div>
                              )}
                              <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0B1120] ring-1 ring-[#1E293B]">
                                {player.isConnected ? (
                                  <Wifi size={10} className="text-[#10B981]" />
                                ) : (
                                  <WifiOff size={10} className="text-[#EF4444]" />
                                )}
                              </div>
                            </div>
                            <span className="mt-3 w-full px-1 text-center text-sm font-semibold leading-tight text-[#F1F5F9] [overflow-wrap:anywhere] sm:text-base">
                              {player.username}
                            </span>
                            <span className="mt-0.5 text-xs text-[#64748B]">
                              {player.isBot ? "AI opponent" : player.isConnected ? "Online" : "Offline"}
                            </span>
                            {player.setupLocked && (
                              <span className="mt-1.5 rounded-full bg-[#3B82F6]/15 px-2 py-0.5 text-[10px] font-bold text-[#3B82F6]">
                                LOCKED
                              </span>
                            )}
                          </>
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-[#64748B]">
                            <div className="h-12 w-12 rounded-full border-2 border-dashed border-[#1E293B] sm:h-14 sm:w-14" />
                            <span className="text-sm font-medium">Waiting...</span>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            {/* Right Column */}
            <div className="grid gap-6">
              <LiveMatchesPanel matches={liveMatches} />

              <GlassCard className="p-4">
                <h2 className="text-lg font-semibold text-slate-50">Room feed</h2>
                <div className="mt-4 grid gap-2">
                  {snapshot.events.length === 0 ? (
                    <p className="text-sm text-slate-500">No room events yet.</p>
                  ) : (
                    snapshot.events.map((event) => (
                      <div
                        className="rounded-md border border-white/10 bg-white/[0.035] p-3"
                        key={event._id}
                      >
                        <p className="text-sm text-slate-200">{event.message}</p>
                        <p className="mt-1 text-xs text-slate-500">{event.type}</p>
                      </div>
                    ))
                  )}
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveMatchesPanel({ matches }: { matches: LiveMatchSummary[] }) {
  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-50">Live matches</h2>
          <p className="mt-1 text-xs text-slate-500">
            Watch running games in this room.
          </p>
        </div>
        <span className="rounded-full border border-emerald-200/25 bg-emerald-300/12 px-2.5 py-1 text-xs font-semibold text-emerald-100">
          {matches.length} live
        </span>
      </div>

      <div className="mt-4 grid gap-2">
        {matches.length === 0 ? (
          <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
            <p className="text-sm text-slate-300">No live matches right now.</p>
            <p className="mt-1 text-xs text-slate-500">
              Running games will appear here as soon as both players lock setup.
            </p>
          </div>
        ) : (
          matches.map((match) => (
            <div
              className={`rounded-md border p-3 transition ${
                match.isOwnMatch
                  ? "border-amber-200/35 bg-amber-200/10"
                  : "border-white/10 bg-white/[0.035]"
              }`}
              key={match.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-100">
                    {match.whiteName} vs {match.blackName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Round {match.roundNumber} / Game {match.gameNumber} / Best of{" "}
                    {match.bestOf}
                  </p>
                </div>
                {match.isOwnMatch && (
                  <span className="shrink-0 rounded-full border border-amber-200/25 bg-amber-200/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-100">
                    Yours
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="font-mono-game text-xs text-slate-500">
                  {match.moveCount} moves / Series {match.seriesScore}
                </p>
                <Link
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-cyan-200/25 bg-cyan-200/10 px-3 text-xs font-semibold text-cyan-50 transition hover:bg-cyan-200/18 active:translate-y-px"
                  to={`/watch/${match.id}`}
                >
                  <Eye className="size-3.5" />
                  Watch
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </GlassCard>
  );
}

function avatarForPlayer(playerId: string): number {
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = playerId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 8 + 1;
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center p-4">
      <div className="grid gap-4">
        <MainPageButton showLabel className="justify-self-center" />
        <GlassCard className="p-6 text-slate-300">{label}</GlassCard>
      </div>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center p-4">
      <div className="grid gap-4">
        <MainPageButton showLabel className="justify-self-center" />
        <GlassCard className="p-6 text-slate-300">{label}</GlassCard>
      </div>
    </div>
  );
}

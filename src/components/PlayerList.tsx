import { Bot, Crown, ShieldCheck, Wifi, WifiOff } from "lucide-react";
import type { PublicPlayer } from "../lib/game";
import { getAvatarImage } from "../lib/utils";
import { ProfileAvatar } from "./ProfileAvatar";
import { GlassCard } from "./ui/Card";

export function PlayerList({ players }: { players: PublicPlayer[] }) {
  return (
    <GlassCard className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-50">Players</h2>
        <span className="text-sm text-slate-500">{players.length} seated</span>
      </div>
      <div className="grid gap-2">
        {players.map((player) => (
          <div
            className="flex items-center justify-between rounded-md border border-white/10 bg-white/[0.03] px-3 py-3"
            key={player.id}
          >
            <div className="flex items-center gap-3">
              <ProfileAvatar
                src={getAvatarImage(avatarForPlayer(player.id))}
                alt={player.username}
                frame={player.selectedFrame}
                size="sm"
              />
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  {player.username}
                  {player.isHost && <Crown className="size-4 text-amber-200" />}
                  {player.isBot && <Bot className="size-4 text-violet-200" />}
                  {player.setupLocked && <ShieldCheck className="size-4 text-cyan-200" />}
                </div>
                <p className="text-xs text-slate-500">
                  {player.isEliminated
                    ? "Eliminated"
                    : `${player.isBot ? "AI opponent" : "Player"} · Round ${player.roundNumber || 0}`}
                </p>
              </div>
            </div>
            {player.isConnected ? (
              <Wifi className="size-4 text-emerald-200" />
            ) : (
              <WifiOff className="size-4 text-rose-200" />
            )}
          </div>
        ))}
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

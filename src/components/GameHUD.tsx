import { Activity, Crown, Gauge, Swords } from "lucide-react";
import type { ReactNode } from "react";
import type { PublicPlayer } from "../lib/game";
import { RoomStatusBadge } from "./RoomStatusBadge";
import { GlassCard } from "./ui/Card";

export function GameHUD({
  roundNumber,
  status,
  white,
  black,
  ply,
  resultReason,
  winner,
  gameNumber,
  bestOf,
  whiteSeriesWins,
  blackSeriesWins,
}: {
  roundNumber: number;
  status: string;
  white?: PublicPlayer | null;
  black?: PublicPlayer | null;
  ply: number;
  resultReason?: string;
  winner?: PublicPlayer | null;
  gameNumber?: number;
  bestOf?: number;
  whiteSeriesWins?: number;
  blackSeriesWins?: number;
}) {
  const engineStatus =
    status === "running" ? "Engine thinking" : status === "pending" ? "Awaiting lock" : "Idle";

  return (
    <GlassCard className="p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-cyan-200/70">
            Round {roundNumber}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-50">
            Game {gameNumber ?? 1} · Best of {bestOf ?? 1}
          </h2>
        </div>
        <RoomStatusBadge status={status} />
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <HudItem icon={<Swords className="size-4" />} label="White" value={white?.username ?? "TBD"} />
        <HudItem icon={<Swords className="size-4" />} label="Black" value={black?.username ?? "TBD"} />
        <HudItem icon={<Gauge className="size-4" />} label="Ply" value={String(ply)} />
        <HudItem
          icon={<Crown className="size-4" />}
          label="Series"
          value={`${whiteSeriesWins ?? 0}-${blackSeriesWins ?? 0}`}
        />
        <HudItem icon={<Activity className="size-4" />} label="Engine" value={engineStatus} />
      </div>
      {(resultReason !== undefined || winner !== null) && (
        <div className="mt-4 rounded-md border border-amber-200/20 bg-amber-200/8 p-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-100">
            <Crown className="size-4" />
            {winner?.username ?? "No winner yet"}
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Result reason: {resultReason?.replaceAll("_", " ") ?? "pending"}
          </p>
        </div>
      )}
    </GlassCard>
  );
}

function HudItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
      <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
        {icon}
        {label}
      </div>
      <p className="truncate text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}

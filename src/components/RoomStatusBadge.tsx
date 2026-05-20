import { cn } from "../lib/utils";

const toneByStatus: Record<string, string> = {
  waiting: "border-cyan-200/25 bg-cyan-200/10 text-cyan-100",
  ready: "border-amber-200/35 bg-amber-200/12 text-amber-100",
  in_progress: "border-violet-200/30 bg-violet-300/12 text-violet-100",
  finished: "border-emerald-200/25 bg-emerald-300/12 text-emerald-100",
  pending: "border-cyan-200/25 bg-cyan-200/10 text-cyan-100",
  running: "border-emerald-200/25 bg-emerald-300/12 text-emerald-100",
  forfeited: "border-rose-200/25 bg-rose-300/12 text-rose-100",
};

export function RoomStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize",
        toneByStatus[status] ?? "border-white/10 bg-white/5 text-slate-200",
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

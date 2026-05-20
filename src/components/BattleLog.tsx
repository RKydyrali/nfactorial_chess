import { ScrollText } from "lucide-react";
import { GlassCard } from "./ui/Card";

export function BattleLog({ moves }: { moves: string[] }) {
  return (
    <GlassCard className="p-4">
      <div className="mb-4 flex items-center gap-2">
        <ScrollText className="size-4 text-cyan-200" />
        <h2 className="text-lg font-semibold text-slate-50">Move log</h2>
      </div>
      <div className="max-h-[420px] overflow-auto pr-1">
        {moves.length === 0 ? (
          <p className="rounded-md border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-500">
            No engine moves yet.
          </p>
        ) : (
          <ol className="grid gap-2">
            {moves.map((move, index) => (
              <li
                className="flex items-center justify-between rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-sm"
                key={`${move}-${index}`}
              >
                <span className="font-mono text-slate-500">{String(index + 1).padStart(2, "0")}</span>
                <span className="font-mono text-slate-100">{move}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </GlassCard>
  );
}

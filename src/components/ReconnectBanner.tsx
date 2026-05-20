import { RotateCcw } from "lucide-react";
import { Button } from "./ui/Button";
import { GlassCard } from "./ui/Card";

export function ReconnectBanner({
  username,
  onReconnect,
}: {
  username?: string;
  onReconnect: () => void;
}) {
  return (
    <GlassCard className="mb-5 flex flex-col justify-between gap-4 border-cyan-200/20 bg-cyan-200/8 p-4 md:flex-row md:items-center">
      <div>
        <p className="text-sm font-semibold text-cyan-50">Saved guest seat found</p>
        <p className="text-sm text-slate-400">
          {username ?? "Your guest"} can rejoin this room from local storage.
        </p>
      </div>
      <Button icon={<RotateCcw className="size-4" />} onClick={onReconnect} variant="secondary">
        Reconnect
      </Button>
    </GlassCard>
  );
}

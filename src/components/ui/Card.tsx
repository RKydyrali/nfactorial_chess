import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function GlassCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-white/10 bg-slate-950/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-xl",
        className,
      )}
      {...props}
    />
  );
}

import { Home } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../lib/utils";

export function MainPageButton({
  className,
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  return (
    <Link
      aria-label="Go to main page"
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-200/35 hover:bg-white/[0.08] hover:text-slate-50 active:translate-y-px",
        !showLabel && "w-10 px-0",
        className,
      )}
      to="/"
    >
      <Home className="size-4" />
      {showLabel && <span>Main page</span>}
    </Link>
  );
}

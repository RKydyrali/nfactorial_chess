import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: ReactNode;
};

const variants: Record<ButtonVariant, string> = {
  primary:
    "border-amber-300/40 bg-amber-300 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] hover:bg-amber-200",
  secondary:
    "border-cyan-200/25 bg-cyan-200/10 text-cyan-50 hover:bg-cyan-200/18",
  ghost:
    "border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]",
  danger:
    "border-rose-300/35 bg-rose-400/15 text-rose-100 hover:bg-rose-400/22",
};

export function Button({
  className,
  children,
  icon,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        className,
      )}
      type={type}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

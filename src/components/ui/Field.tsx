import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  helper?: ReactNode;
  error?: ReactNode;
};

export function Field({ label, helper, error, className, ...props }: FieldProps) {
  return (
    <label className="grid gap-2 text-sm text-slate-200">
      <span className="font-medium">{label}</span>
      <input
        className={cn(
          "min-h-11 rounded-md border border-white/10 bg-[#151D2E] px-3 text-slate-50 outline-none transition placeholder:text-slate-500 focus:border-[#3B82F6]/50 focus:ring-2 focus:ring-[#3B82F6]/15",
          className,
        )}
        {...props}
      />
      {helper !== undefined && <span className="text-xs text-slate-500">{helper}</span>}
      {error !== undefined && <span className="text-xs text-rose-200">{error}</span>}
    </label>
  );
}

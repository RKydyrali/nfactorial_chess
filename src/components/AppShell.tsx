import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isGameRoute = ["/room/", "/shop/", "/setup/", "/watch/", "/results/"].some((prefix) =>
    location.pathname.startsWith(prefix),
  );
  const needsPagePadding = ["/profile", "/leaderboard", "/billing", "/uploads", "/cosmetics"].some((path) =>
    location.pathname.startsWith(path),
  );

  return (
    <div className="min-h-[100dvh] overflow-hidden bg-[#0B1120] text-slate-50">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(59,130,246,0.10),transparent_35%),radial-gradient(circle_at_92%_18%,rgba(16,185,129,0.08),transparent_34%),linear-gradient(135deg,#070912_0%,#0B1120_48%,#090b12_100%)]" />
        <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:48px_48px]" />
      </div>

      <main
        className={`relative z-10 min-h-[100dvh] ${
          needsPagePadding && !isGameRoute ? "px-4 py-8 md:px-6" : ""
        }`}
      >
        {children}
      </main>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        {eyebrow !== undefined && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-50 md:text-5xl">
          {title}
        </h1>
        {description !== undefined && (
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-400">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

import { useQuery } from "convex/react";
import { Medal } from "lucide-react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { MainPageButton } from "../components/MainPageButton";
import { GlassCard } from "../components/ui/Card";

const CITIES = [
  "Almaty",
  "Astana",
  "Shymkent",
  "Karaganda",
  "Aktobe",
  "Taraz",
  "Pavlodar",
  "Oskemen",
  "Semey",
  "Atyrau",
  "Kostanay",
  "Kyzylorda",
  "Oral",
  "Petropavl",
  "Aktau",
  "Turkistan",
  "Kokshetau",
  "Taldykorgan",
];

export function LeaderboardPage() {
  const [city, setCity] = useState("Almaty");
  const leaders = useQuery(api.profiles.getCityLeaderboard, { city });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
            Kazakhstan ranking
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-50">City leaderboard</h1>
          <p className="mt-3 text-slate-400">Rank is Elo-style. Hours and win ratio are shown for context.</p>
        </div>
        <MainPageButton showLabel />
      </div>
      <GlassCard className="mb-5 p-4">
        <select
          className="min-h-11 w-full rounded-md border border-white/10 bg-slate-950/75 px-3 text-slate-50 md:w-80"
          onChange={(event) => setCity(event.target.value)}
          value={city}
        >
          {CITIES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </GlassCard>

      <div className="grid gap-3">
        {(leaders ?? []).map((profile, index) => (
          <GlassCard className="grid grid-cols-[auto_1fr_auto] items-center gap-4 p-4" key={profile._id}>
            <div className="flex size-10 items-center justify-center rounded-md border border-amber-200/25 bg-amber-200/10">
              {index < 3 ? <Medal className="size-5 text-amber-200" /> : index + 1}
            </div>
            <div>
              <p className="font-semibold text-slate-50">{profile.username}</p>
              <p className="text-sm text-slate-500">
                Win ratio {(profile.winRatio * 100).toFixed(0)}% · Hours{" "}
                {(profile.hoursPlayedMs / 3_600_000).toFixed(1)}
              </p>
            </div>
            <p className="text-xl font-bold text-cyan-100">{profile.rating}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

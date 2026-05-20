import type { Id } from "../../convex/_generated/dataModel";
import type { PublicPlayer } from "../lib/game";
import { rewardForRound } from "../lib/game";
import { RoomStatusBadge } from "./RoomStatusBadge";
import { GlassCard } from "./ui/Card";

type Match = {
  _id: Id<"matches">;
  roundNumber: number;
  playerWhiteId: Id<"players">;
  playerBlackId: Id<"players">;
  winnerId?: Id<"players">;
  loserId?: Id<"players">;
  status: string;
  resultReason?: string;
  gameNumber?: number;
  bestOf?: number;
  whiteSeriesWins?: number;
  blackSeriesWins?: number;
};

type Round = {
  roundNumber: number;
  matchIds: Id<"matches">[];
  byePlayerIds?: Id<"players">[];
};

export function BracketView({
  rounds,
  matches,
  players,
}: {
  rounds: Round[];
  matches: Match[];
  players: PublicPlayer[];
}) {
  const matchById = new Map(matches.map((match) => [match._id, match]));
  const playerById = new Map(players.map((player) => [player.id, player]));

  if (rounds.length === 0) {
    return (
      <GlassCard className="p-6 text-sm text-slate-400">
        Bracket appears after the host starts the game.
      </GlassCard>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
      {rounds.map((round) => (
        <GlassCard className="p-4" key={round.roundNumber}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-50">
                Round {round.roundNumber}
              </h2>
              <p className="text-sm text-slate-500">
                Winner reward: {rewardForRound(round.roundNumber)}
              </p>
            </div>
          </div>
          <div className="grid gap-3">
            {(round.byePlayerIds ?? []).map((playerId) => {
              const player = playerById.get(playerId);
              return (
                <div
                  className="rounded-md border border-cyan-200/20 bg-cyan-200/10 p-3 text-sm text-cyan-100"
                  key={`bye-${playerId}`}
                >
                  {player?.username ?? "Player"} advances by bye
                </div>
              );
            })}
            {round.matchIds.map((matchId) => {
              const match = matchById.get(matchId);
              if (match === undefined) {
                return null;
              }
              const white = playerById.get(match.playerWhiteId);
              const black = playerById.get(match.playerBlackId);
              const winner = match.winnerId === undefined ? null : playerById.get(match.winnerId);
              return (
                <div
                  className="rounded-md border border-white/10 bg-white/[0.035] p-3"
                  key={match._id}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                      Game {match.gameNumber ?? 1} · Best of {match.bestOf ?? 1}
                    </span>
                    <RoomStatusBadge status={match.status} />
                  </div>
                  <div className="grid gap-2 text-sm">
                    <BracketPlayer name={white?.username ?? "White"} won={winner?.id === white?.id} />
                    <BracketPlayer name={black?.username ?? "Black"} won={winner?.id === black?.id} />
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    Series {match.whiteSeriesWins ?? 0}-{match.blackSeriesWins ?? 0} ·{" "}
                    {match.resultReason?.replaceAll("_", " ") ?? "Result pending"}
                  </p>
                </div>
              );
            })}
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

function BracketPlayer({ name, won }: { name: string; won: boolean }) {
  return (
    <div className="flex items-center justify-between rounded border border-white/10 px-3 py-2">
      <span className={won ? "font-semibold text-amber-100" : "text-slate-300"}>{name}</span>
      {won && <span className="text-xs uppercase tracking-[0.16em] text-amber-200">Winner</span>}
    </div>
  );
}

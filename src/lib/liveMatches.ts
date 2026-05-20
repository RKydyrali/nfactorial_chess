import type { Id } from "../../convex/_generated/dataModel";
import type { PublicPlayer } from "./game";

export type LiveMatch = {
  _id: Id<"matches">;
  roundNumber: number;
  gameNumber?: number;
  bestOf?: number;
  whiteSeriesWins?: number;
  blackSeriesWins?: number;
  playerWhiteId: Id<"players">;
  playerBlackId: Id<"players">;
  status: string;
  moveHistory: string[];
  createdAt: number;
};

export type LiveMatchSummary = {
  id: Id<"matches">;
  roundNumber: number;
  gameNumber: number;
  bestOf: number;
  whiteName: string;
  blackName: string;
  moveCount: number;
  isOwnMatch: boolean;
  seriesScore: string;
};

export function getLiveMatchSummaries({
  matches,
  players,
  currentPlayerId,
}: {
  matches: LiveMatch[];
  players: PublicPlayer[];
  currentPlayerId?: Id<"players">;
}): LiveMatchSummary[] {
  const playerById = new Map(players.map((player) => [player.id, player]));

  return matches
    .filter((match) => match.status === "running")
    .sort((left, right) => {
      if (left.roundNumber !== right.roundNumber) {
        return left.roundNumber - right.roundNumber;
      }
      if ((left.gameNumber ?? 1) !== (right.gameNumber ?? 1)) {
        return (left.gameNumber ?? 1) - (right.gameNumber ?? 1);
      }
      return left.createdAt - right.createdAt;
    })
    .map((match) => {
      const white = playerById.get(match.playerWhiteId);
      const black = playerById.get(match.playerBlackId);
      const whiteSeriesWins = match.whiteSeriesWins ?? 0;
      const blackSeriesWins = match.blackSeriesWins ?? 0;

      return {
        id: match._id,
        roundNumber: match.roundNumber,
        gameNumber: match.gameNumber ?? 1,
        bestOf: match.bestOf ?? 1,
        whiteName: white?.username ?? "White",
        blackName: black?.username ?? "Black",
        moveCount: match.moveHistory.length,
        isOwnMatch:
          currentPlayerId !== undefined &&
          (match.playerWhiteId === currentPlayerId || match.playerBlackId === currentPlayerId),
        seriesScore: `${whiteSeriesWins}-${blackSeriesWins}`,
      };
    });
}

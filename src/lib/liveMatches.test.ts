import { describe, expect, it } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";
import { getLiveMatchSummaries } from "./liveMatches";
import type { PublicPlayer } from "./game";

const players = [
  player("player-1", "Aruzhan", "match-1"),
  player("player-2", "Daniyar", "match-1"),
  player("player-3", "Miras", "match-2"),
  player("player-4", "Tomiris", "match-2"),
];

describe("live match helpers", () => {
  it("returns only running matches with player names and own-match highlighting", () => {
    const summaries = getLiveMatchSummaries({
      matches: [
        match("match-1", "running", "player-1", "player-2", ["e4", "e5"]),
        match("match-2", "pending", "player-3", "player-4", []),
        match("match-3", "finished", "player-1", "player-3", ["d4"]),
      ],
      players,
      currentPlayerId: "player-2" as Id<"players">,
    });

    expect(summaries).toEqual([
      {
        id: "match-1",
        roundNumber: 1,
        gameNumber: 1,
        bestOf: 3,
        whiteName: "Aruzhan",
        blackName: "Daniyar",
        moveCount: 2,
        isOwnMatch: true,
        seriesScore: "0-0",
      },
    ]);
  });

  it("sorts live matches by round, game, then creation time", () => {
    const summaries = getLiveMatchSummaries({
      matches: [
        match("match-3", "running", "player-1", "player-2", [], 2, 1, 30),
        match("match-2", "running", "player-3", "player-4", [], 1, 2, 20),
        match("match-1", "running", "player-1", "player-4", [], 1, 1, 10),
      ],
      players,
      currentPlayerId: undefined,
    });

    expect(summaries.map((summary) => summary.id)).toEqual([
      "match-1",
      "match-2",
      "match-3",
    ]);
  });
});

function player(id: string, username: string, currentMatchId?: string): PublicPlayer {
  return {
    id: id as Id<"players">,
    currentMatchId: currentMatchId as Id<"matches"> | undefined,
    username,
    isHost: false,
    isBot: false,
    isConnected: true,
    isEliminated: false,
    wins: 0,
    roundNumber: 1,
    setupLocked: false,
  };
}

function match(
  id: string,
  status: string,
  playerWhiteId: string,
  playerBlackId: string,
  moveHistory: string[],
  roundNumber = 1,
  gameNumber = 1,
  createdAt = 1,
) {
  return {
    _id: id as Id<"matches">,
    roundNumber,
    gameNumber,
    bestOf: 3,
    whiteSeriesWins: 0,
    blackSeriesWins: 0,
    playerWhiteId: playerWhiteId as Id<"players">,
    playerBlackId: playerBlackId as Id<"players">,
    status,
    moveHistory,
    createdAt,
  };
}

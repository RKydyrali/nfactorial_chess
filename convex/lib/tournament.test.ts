import { describe, expect, it } from "vitest";
import {
  generatePlayoffRound,
  getBestOfForStage,
  getRequiredWins,
  isSupportedBestOf,
  isSupportedPlayerCount,
  resolveSeries,
} from "./tournament";

describe("flexible tournament rules", () => {
  it("supports even player counts for custom playoff brackets", () => {
    expect(isSupportedPlayerCount(2)).toBe(true);
    expect(isSupportedPlayerCount(6)).toBe(true);
    expect(isSupportedPlayerCount(10)).toBe(true);
    expect(isSupportedPlayerCount(12)).toBe(true);
    expect(isSupportedPlayerCount(16)).toBe(true);

    expect(isSupportedPlayerCount(1)).toBe(false);
    expect(isSupportedPlayerCount(3)).toBe(false);
    expect(isSupportedPlayerCount(18)).toBe(false);
  });

  it("supports best-of 1, 3, and 5 with majority wins", () => {
    expect(isSupportedBestOf(1)).toBe(true);
    expect(isSupportedBestOf(3)).toBe(true);
    expect(isSupportedBestOf(5)).toBe(true);
    expect(isSupportedBestOf(2)).toBe(false);

    expect(getRequiredWins(1)).toBe(1);
    expect(getRequiredWins(3)).toBe(2);
    expect(getRequiredWins(5)).toBe(3);
  });

  it("resolves a series only when one side reaches the majority", () => {
    expect(resolveSeries({ bestOf: 5, whiteWins: 2, blackWins: 1 })).toEqual({
      decided: false,
    });
    expect(resolveSeries({ bestOf: 5, whiteWins: 3, blackWins: 1 })).toEqual({
      decided: true,
      winnerSide: "white",
      loserSide: "black",
    });
    expect(resolveSeries({ bestOf: 3, whiteWins: 0, blackWins: 2 })).toEqual({
      decided: true,
      winnerSide: "black",
      loserSide: "white",
    });
  });

  it("forces the final to one game while earlier rounds use the room setting", () => {
    expect(getBestOfForStage({ activePlayers: 8, roomBestOf: 5 })).toBe(5);
    expect(getBestOfForStage({ activePlayers: 2, roomBestOf: 5 })).toBe(1);
  });

  it("assigns byes for non-power-of-two playoff rounds", () => {
    const round = generatePlayoffRound(
      ["p1", "p2", "p3", "p4", "p5", "p6"],
      (ids) => ids,
    );

    expect(round.byes).toEqual(["p1", "p2"]);
    expect(round.pairs).toEqual([
      { playerWhiteId: "p3", playerBlackId: "p4" },
      { playerWhiteId: "p5", playerBlackId: "p6" },
    ]);
  });
});

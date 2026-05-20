import { describe, expect, it } from "vitest";
import {
  PIECE_PRICES,
  applyEngineMoveState,
  buildMatchFen,
  clearRosterPlacements,
  generateFirstRoundPairs,
  hasRepeatedBacktrackingCycle,
  hashGuestToken,
  isPowerOfTwoPlayerCount,
  materialValueFromFen,
  mirrorSquare180,
  rewardForWin,
  validateSetup,
} from "./royale";

describe("Chess Royale rules", () => {
  it("accepts only power-of-two player counts", () => {
    expect(isPowerOfTwoPlayerCount(2)).toBe(true);
    expect(isPowerOfTwoPlayerCount(4)).toBe(true);
    expect(isPowerOfTwoPlayerCount(8)).toBe(true);
    expect(isPowerOfTwoPlayerCount(16)).toBe(true);

    expect(isPowerOfTwoPlayerCount(0)).toBe(false);
    expect(isPowerOfTwoPlayerCount(6)).toBe(false);
    expect(isPowerOfTwoPlayerCount(10)).toBe(false);
    expect(isPowerOfTwoPlayerCount(18)).toBe(false);
  });

  it("hashes guest tokens with the session id as salt", async () => {
    const first = await hashGuestToken("session-a", "secret-token");
    const second = await hashGuestToken("session-a", "secret-token");
    const otherSession = await hashGuestToken("session-b", "secret-token");

    expect(first).toBe(second);
    expect(first).not.toBe("secret-token");
    expect(first).not.toBe(otherSession);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("enforces setup placement rules by piece type", () => {
    const result = validateSetup([
      { id: "king", type: "king", localSquare: "e1", isPlaced: true },
      { id: "pawn", type: "pawn", localSquare: "a2", isPlaced: true },
      { id: "queen", type: "queen", localSquare: "d1", isPlaced: true },
      { id: "bench-rook", type: "rook", localSquare: null, isPlaced: false },
    ]);

    expect(result.ok).toBe(true);

    expect(
      validateSetup([
        { id: "king", type: "king", localSquare: "e2", isPlaced: true },
      ]).errors,
    ).toContain("King must be placed on local rank 1.");

    expect(
      validateSetup([
        { id: "king", type: "king", localSquare: "e1", isPlaced: true },
        { id: "pawn", type: "pawn", localSquare: "a1", isPlaced: true },
      ]).errors,
    ).toContain("Pawns must be placed on local rank 2.");

    expect(
      validateSetup([
        { id: "king-a", type: "king", localSquare: "e1", isPlaced: true },
        { id: "king-b", type: "king", localSquare: "d1", isPlaced: true },
      ]).errors,
    ).toContain("Setup must contain exactly one King.");

    expect(
      validateSetup([
        { id: "king", type: "king", localSquare: "e1", isPlaced: true },
        { id: "rook", type: "rook", localSquare: "e1", isPlaced: true },
      ]).errors,
    ).toContain("Square e1 is occupied by multiple pieces.");
  });

  it("mirrors black setup and emits fixed chess-compatible FEN fields", () => {
    expect(mirrorSquare180("a1")).toBe("h8");
    expect(mirrorSquare180("e1")).toBe("d8");
    expect(mirrorSquare180("a2")).toBe("h7");

    const fen = buildMatchFen(
      [
        { id: "wk", type: "king", localSquare: "e1", isPlaced: true },
        { id: "wp", type: "pawn", localSquare: "a2", isPlaced: true },
        { id: "wq", type: "queen", localSquare: "d1", isPlaced: true },
      ],
      [
        { id: "bk", type: "king", localSquare: "e1", isPlaced: true },
        { id: "bp", type: "pawn", localSquare: "a2", isPlaced: true },
        { id: "br", type: "rook", localSquare: "h1", isPlaced: true },
      ],
    );

    expect(fen).toBe("r2k4/7p/8/8/8/8/P7/3QK3 w - - 0 1");
  });

  it("prevents duplicate or stale engine moves", () => {
    const running = {
      status: "running" as const,
      ply: 3,
      fen: "before",
      moveHistory: ["e2e4", "e7e5", "g1f3"],
    };

    expect(
      applyEngineMoveState(running, {
        expectedPly: 3,
        move: "b8c6",
        nextFen: "after",
      }),
    ).toEqual({
      changed: true,
      match: {
        status: "running",
        ply: 4,
        fen: "after",
        moveHistory: ["e2e4", "e7e5", "g1f3", "b8c6"],
      },
    });

    expect(
      applyEngineMoveState(running, {
        expectedPly: 2,
        move: "b8c6",
        nextFen: "after",
      }).changed,
    ).toBe(false);

    expect(
      applyEngineMoveState(
        { ...running, status: "finished" as const },
        { expectedPly: 3, move: "b8c6", nextFen: "after" },
      ).changed,
    ).toBe(false);
  });

  it("detects repeated backtracking cycles", () => {
    expect(
      hasRepeatedBacktrackingCycle([
        "g1f3",
        "g8f6",
        "f3g1",
        "f6g8",
        "g1f3",
        "g8f6",
        "f3g1",
        "f6g8",
      ]),
    ).toBe(true);

    expect(
      hasRepeatedBacktrackingCycle(["g1f3", "g8f6", "f3g1", "e7e5"]),
    ).toBe(false);
  });

  it("clears placements after matches while preserving roster pieces", () => {
    expect(
      clearRosterPlacements([
        { id: "king", type: "king", localSquare: "e1", isPlaced: true },
        { id: "queen", type: "queen", localSquare: "d1", isPlaced: true },
      ]),
    ).toEqual([
      { id: "king", type: "king", localSquare: null, isPlaced: false },
      { id: "queen", type: "queen", localSquare: null, isPlaced: false },
    ]);
  });

  it("generates deterministic first-round pairs from a supplied shuffle", () => {
    const pairs = generateFirstRoundPairs(["p1", "p2", "p3", "p4"], () => [
      "p3",
      "p1",
      "p4",
      "p2",
    ]);

    expect(pairs).toEqual([
      { roundNumber: 1, playerWhiteId: "p3", playerBlackId: "p1" },
      { roundNumber: 1, playerWhiteId: "p4", playerBlackId: "p2" },
    ]);
  });

  it("keeps economy constants simple and rebalances through one table", () => {
    expect(PIECE_PRICES).toEqual({
      pawn: 1,
      knight: 3,
      bishop: 3,
      rook: 5,
      queen: 9,
      king: 0,
    });
    expect(rewardForWin(3)).toBe(8);
  });

  it("counts remaining material from a FEN board for draw tiebreaks", () => {
    const fen = "4k3/8/8/3q4/8/8/4P3/4K3 w - - 0 1";

    expect(materialValueFromFen(fen, "white")).toBe(1);
    expect(materialValueFromFen(fen, "black")).toBe(9);
  });
});

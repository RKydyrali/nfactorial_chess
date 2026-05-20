import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { chooseAggressiveMove, chooseDifficultyMove } from "./engineMoves";

describe("engine move ranking", () => {
  it("punishes immediate backtracking when alternatives exist", () => {
    const move = chooseAggressiveMove(
      "rnbqkb1r/pppppppp/5n2/8/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 2 2",
      ["g1f3", "g8f6"],
      "f3g1",
    );

    expect(move).not.toBe("f3g1");
  });

  it("prefers an available capture over a quiet move", () => {
    const move = chooseAggressiveMove(
      "4k3/8/8/8/3q4/4Q3/8/4K3 w - - 0 1",
      [],
      "e1f1",
    );

    expect(move).toBe("e3d4");
  });

  it("prioritizes immediate mate over a merely preferred stockfish move", () => {
    const fen = "6k1/5Q2/6K1/8/8/8/8/8 w - - 0 1";
    const move = chooseAggressiveMove(
      fen,
      [],
      "g6f6",
    );
    const after = new Chess(fen);
    after.move(move ?? "");

    expect(move).not.toBe("g6f6");
    expect(after.isCheckmate()).toBe(true);
  });

  it("uses difficulty to let weaker bots make tactical mistakes without repeating", () => {
    const fen = "4k3/8/8/8/3q4/4Q3/8/4K3 w - - 0 1";

    expect(chooseDifficultyMove(fen, [], "e1f1", "expert")).toBe("e3d4");
    expect(chooseDifficultyMove(fen, [], "e1f1", "easy")).toBe("e1f1");
  });
});

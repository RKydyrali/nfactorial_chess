import { describe, expect, it } from "vitest";
import { parseFenPlacement } from "./fen";

describe("FEN placement parser", () => {
  it("maps server FEN pieces to board squares for display", () => {
    const pieces = parseFenPlacement(
      "r2k4/7p/8/8/8/8/P7/3QK3 w - - 0 1",
    );

    expect(pieces).toEqual({
      a8: { color: "black", type: "rook", symbol: "r" },
      d8: { color: "black", type: "king", symbol: "k" },
      h7: { color: "black", type: "pawn", symbol: "p" },
      a2: { color: "white", type: "pawn", symbol: "P" },
      d1: { color: "white", type: "queen", symbol: "Q" },
      e1: { color: "white", type: "king", symbol: "K" },
    });
  });

  it("rejects malformed placement rows", () => {
    expect(() => parseFenPlacement("8/8/8/8/8/8/8 w - - 0 1")).toThrow(
      "FEN placement must contain 8 ranks.",
    );
    expect(() => parseFenPlacement("9/8/8/8/8/8/8/8 w - - 0 1")).toThrow(
      "FEN rank 8 must contain 8 files.",
    );
  });
});

import { describe, expect, it } from "vitest";
import {
  generatePieceSkinPrompt,
  getStarterCosmeticAssets,
} from "./cosmetics";

describe("cosmetics prompts", () => {
  it("keeps piece skins cosmetic, readable, and standard-chess recognizable", () => {
    const prompt = generatePieceSkinPrompt("knight", "frost regalia", "rare");

    expect(prompt).toContain("horse-head chess knight");
    expect(prompt).toContain("transparent background");
    expect(prompt).toContain("readable at 48px, 64px, and 96px");
    expect(prompt).toContain("no text");
    expect(prompt).toContain("Cosmetic asset only");
    expect(prompt).toContain("do not imply rule changes");
  });

  it("ships a starter asset for every canonical piece", () => {
    const pieces = getStarterCosmeticAssets()
      .filter((asset) => asset.kind === "piece")
      .map((asset) => asset.pieceType)
      .sort();

    expect(pieces).toEqual([
      "bishop",
      "king",
      "knight",
      "pawn",
      "queen",
      "rook",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import {
  KAZAKHSTAN_CITIES,
  applyEloResult,
  calculateMatchXp,
  canUploadCustomFigure,
} from "./progression";

describe("profile progression rules", () => {
  it("updates equal Elo ratings by the standard k-factor split", () => {
    expect(applyEloResult(1200, 1200, "white")).toEqual({
      whiteRating: 1216,
      blackRating: 1184,
      whiteDelta: 16,
      blackDelta: -16,
    });
  });

  it("awards XP from match duration and result bonuses", () => {
    expect(
      calculateMatchXp({
        durationMs: 5 * 60_000,
        wonSeries: true,
        wonTournament: false,
      }),
    ).toBe(30);

    expect(
      calculateMatchXp({
        durationMs: 30_000,
        wonSeries: false,
        wonTournament: true,
      }),
    ).toBe(101);
  });

  it("gates custom uploads behind active subscription states", () => {
    expect(canUploadCustomFigure("active")).toBe(true);
    expect(canUploadCustomFigure("trialing")).toBe(true);
    expect(canUploadCustomFigure("canceled")).toBe(false);
    expect(canUploadCustomFigure(undefined)).toBe(false);
  });

  it("includes the main Kazakhstan city leaderboard options", () => {
    expect(KAZAKHSTAN_CITIES).toContain("Almaty");
    expect(KAZAKHSTAN_CITIES).toContain("Astana");
    expect(KAZAKHSTAN_CITIES).toContain("Oral");
    expect(KAZAKHSTAN_CITIES).toContain("Taldykorgan");
  });
});

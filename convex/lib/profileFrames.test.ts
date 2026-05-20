import { describe, expect, it } from "vitest";
import {
  FREE_PROFILE_FRAME_COST,
  canUnlockProfileFrame,
  getStarterProfileFrameCatalog,
  planProfileFrameCatalogCreates,
  profileFrameAccessState,
  resolveSelectedFrameForUser,
} from "./profileFrames";

describe("profile frame catalog", () => {
  it("ships a sorted starter catalog with free and XP-locked frames", () => {
    const catalog = getStarterProfileFrameCatalog();

    expect(catalog.map((frame) => frame.catalogKey)).toEqual([
      "nfactorial-crimson",
      "steppe-gold",
      "neon-alatau",
      "champion-koshkar",
    ]);
    expect(catalog[0]).toMatchObject({
      frameName: "nFactorial Crimson",
      costXp: FREE_PROFILE_FRAME_COST,
      tier: "free",
      imageUrl: "/profile-frames/nfactorial-crimson.svg",
    });
    expect(catalog.some((frame) => frame.tier === "xp")).toBe(true);
  });

  it("plans only missing catalog creates so initialization is idempotent", () => {
    const catalog = getStarterProfileFrameCatalog();
    const creates = planProfileFrameCatalogCreates([
      { catalogKey: catalog[0].catalogKey },
      { catalogKey: catalog[2].catalogKey },
      { catalogKey: "custom-user-frame" },
      {},
    ]);

    expect(creates.map((frame) => frame.catalogKey)).toEqual([
      "steppe-gold",
      "champion-koshkar",
    ]);
    expect(planProfileFrameCatalogCreates(catalog).length).toBe(0);
  });

  it("allows free frames and blocks paid frames until enough XP is available", () => {
    expect(
      canUnlockProfileFrame({
        frameCostXp: FREE_PROFILE_FRAME_COST,
        profileXp: 0,
        alreadyPurchased: false,
      }),
    ).toEqual({ ok: true, costXp: 0 });

    expect(
      canUnlockProfileFrame({
        frameCostXp: 220,
        profileXp: 90,
        alreadyPurchased: false,
      }),
    ).toEqual({ ok: false, reason: "not_enough_xp", missingXp: 130 });

    expect(
      canUnlockProfileFrame({
        frameCostXp: 360,
        profileXp: 0,
        alreadyPurchased: true,
      }),
    ).toEqual({ ok: true, costXp: 0 });
  });

  it("describes selected, owned, free, and locked user-facing frame states", () => {
    expect(
      profileFrameAccessState({
        frameId: "free",
        selectedFrameId: "free",
        purchasedFrameIds: [],
        costXp: 0,
        profileXp: 0,
      }),
    ).toBe("selected");

    expect(
      profileFrameAccessState({
        frameId: "owned",
        selectedFrameId: "other",
        purchasedFrameIds: ["owned"],
        costXp: 240,
        profileXp: 0,
      }),
    ).toBe("owned");

    expect(
      profileFrameAccessState({
        frameId: "free",
        selectedFrameId: undefined,
        purchasedFrameIds: [],
        costXp: 0,
        profileXp: 0,
      }),
    ).toBe("free");

    expect(
      profileFrameAccessState({
        frameId: "paid",
        selectedFrameId: undefined,
        purchasedFrameIds: [],
        costXp: 220,
        profileXp: 30,
      }),
    ).toBe("locked");
  });

  it("resolves selected frame metadata for a player user id", () => {
    const selected = resolveSelectedFrameForUser({
      userId: "user-1",
      profiles: [
        { userId: "user-1", selectedFrameId: "frame-1" },
        { userId: "user-2", selectedFrameId: "frame-2" },
      ],
      frames: [
        {
          id: "frame-1",
          frameName: "nFactorial Crimson",
          imageUrl: "/profile-frames/nfactorial-crimson.svg",
        },
      ],
    });

    expect(selected).toEqual({
      frameName: "nFactorial Crimson",
      imageUrl: "/profile-frames/nfactorial-crimson.svg",
    });
    expect(
      resolveSelectedFrameForUser({
        userId: undefined,
        profiles: [],
        frames: [],
      }),
    ).toBeUndefined();
  });
});

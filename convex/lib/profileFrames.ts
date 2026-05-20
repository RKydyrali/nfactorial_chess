export type ProfileFrameTier = "free" | "xp";

export type StarterProfileFrame = {
  catalogKey: string;
  frameName: string;
  costXp: number;
  tier: ProfileFrameTier;
  sortOrder: number;
  prompt: string;
  imageUrl: string;
};

export type ProfileFrameAccessState =
  | "selected"
  | "owned"
  | "free"
  | "available"
  | "locked";

export type SelectedProfileFrame = {
  frameName: string;
  imageUrl?: string;
};

export const FREE_PROFILE_FRAME_COST = 0;

const STARTER_PROFILE_FRAMES: StarterProfileFrame[] = [
  {
    catalogKey: "nfactorial-crimson",
    frameName: "nFactorial Crimson",
    costXp: FREE_PROFILE_FRAME_COST,
    tier: "free",
    sortOrder: 10,
    imageUrl: "/profile-frames/nfactorial-crimson.svg",
    prompt:
      "Premium gamer profile frame inspired by the nFactorial red circular mark, crisp white inner geometry, clean center avatar area, no watermark.",
  },
  {
    catalogKey: "steppe-gold",
    frameName: "Steppe Gold",
    costXp: FREE_PROFILE_FRAME_COST,
    tier: "free",
    sortOrder: 20,
    imageUrl: "/profile-frames/steppe-gold.svg",
    prompt:
      "Premium gamer profile frame inspired by Kazakhstan steppe gold, ornamental geometry, clean center avatar area, no watermark.",
  },
  {
    catalogKey: "neon-alatau",
    frameName: "Neon Alatau",
    costXp: 220,
    tier: "xp",
    sortOrder: 30,
    imageUrl: "/profile-frames/neon-alatau.svg",
    prompt:
      "Premium gamer profile frame inspired by Alatau mountains and cyan neon, clean center avatar area, no watermark.",
  },
  {
    catalogKey: "champion-koshkar",
    frameName: "Champion Koshkar",
    costXp: 360,
    tier: "xp",
    sortOrder: 40,
    imageUrl: "/profile-frames/champion-koshkar.svg",
    prompt:
      "Legendary gamer profile frame with Kazakh koshkar-muiz ornament, trophy accents, clean center avatar area, no watermark.",
  },
];

export function getStarterProfileFrameCatalog(): StarterProfileFrame[] {
  return STARTER_PROFILE_FRAMES.map((frame) => ({ ...frame }));
}

export function planProfileFrameCatalogCreates(
  existing: Array<{ catalogKey?: string; frameName?: string }>,
): StarterProfileFrame[] {
  const existingKeys = new Set(
    existing
      .map((frame) => frame.catalogKey)
      .filter((key): key is string => key !== undefined),
  );
  const existingNames = new Set(
    existing
      .map((frame) => frame.frameName)
      .filter((name): name is string => name !== undefined),
  );

  return getStarterProfileFrameCatalog().filter(
    (frame) =>
      !existingKeys.has(frame.catalogKey) && !existingNames.has(frame.frameName),
  );
}

export function canUnlockProfileFrame({
  alreadyPurchased,
  frameCostXp,
  profileXp,
}: {
  alreadyPurchased: boolean;
  frameCostXp: number;
  profileXp: number;
}):
  | { ok: true; costXp: number }
  | { ok: false; reason: "not_enough_xp"; missingXp: number } {
  if (alreadyPurchased || frameCostXp <= FREE_PROFILE_FRAME_COST) {
    return { ok: true, costXp: FREE_PROFILE_FRAME_COST };
  }
  if (profileXp < frameCostXp) {
    return {
      ok: false,
      reason: "not_enough_xp",
      missingXp: frameCostXp - profileXp,
    };
  }
  return { ok: true, costXp: frameCostXp };
}

export function profileFrameAccessState({
  costXp,
  frameId,
  profileXp,
  purchasedFrameIds,
  selectedFrameId,
}: {
  costXp: number;
  frameId: string;
  profileXp: number;
  purchasedFrameIds: string[];
  selectedFrameId?: string;
}): ProfileFrameAccessState {
  if (selectedFrameId === frameId) {
    return "selected";
  }
  if (purchasedFrameIds.includes(frameId)) {
    return "owned";
  }
  if (costXp <= FREE_PROFILE_FRAME_COST) {
    return "free";
  }
  return profileXp >= costXp ? "available" : "locked";
}

export function resolveSelectedFrameForUser({
  frames,
  profiles,
  userId,
}: {
  userId?: string;
  profiles: Array<{ userId: string; selectedFrameId?: string }>;
  frames: Array<{ id: string; frameName: string; imageUrl?: string }>;
}): SelectedProfileFrame | undefined {
  if (userId === undefined) {
    return undefined;
  }

  const profile = profiles.find((candidate) => candidate.userId === userId);
  if (profile?.selectedFrameId === undefined) {
    return undefined;
  }

  const frame = frames.find((candidate) => candidate.id === profile.selectedFrameId);
  if (frame === undefined) {
    return undefined;
  }

  return {
    frameName: frame.frameName,
    imageUrl: frame.imageUrl,
  };
}

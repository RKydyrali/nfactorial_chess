import { v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  DEFAULT_ELO,
  KAZAKHSTAN_CITIES,
  type KazakhstanCity,
} from "./lib/progression";
import {
  canUnlockProfileFrame,
  getStarterProfileFrameCatalog,
  planProfileFrameCatalogCreates,
} from "./lib/profileFrames";

export const getMyProfile = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      return null;
    }

    const profile = await getProfileByUserId(ctx, identity.tokenIdentifier);
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", identity.tokenIdentifier))
      .unique();
    const history = await ctx.db
      .query("matchHistory")
      .withIndex("by_user", (q) => q.eq("userId", identity.tokenIdentifier))
      .order("desc")
      .take(20);
    const uploads = await ctx.db
      .query("figureSkins")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", identity.tokenIdentifier))
      .collect();
    const purchases = await ctx.db
      .query("profileFramePurchases")
      .withIndex("by_user", (q) => q.eq("userId", identity.tokenIdentifier))
      .collect();
    const frames = await getFrameCatalog(ctx, identity.tokenIdentifier);

    return {
      profile,
      subscription,
      history,
      uploads,
      frames,
      purchases,
      cities: KAZAKHSTAN_CITIES,
    };
  },
});

export const updateMyProfile = mutation({
  args: {
    username: v.optional(v.string()),
    city: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    if (
      args.city !== undefined &&
      !KAZAKHSTAN_CITIES.includes(args.city as KazakhstanCity)
    ) {
      throw new Error("Unsupported city.");
    }

    const profile = await ensureProfile(ctx, {
      userId: identity.tokenIdentifier,
      username: identity.name ?? identity.nickname ?? identity.email ?? "Player",
    });
    await ctx.db.patch(profile._id, {
      username: args.username?.trim() || profile.username,
      city: args.city ?? profile.city,
      updatedAt: Date.now(),
    });
    return await ctx.db.get(profile._id);
  },
});

export const getCityLeaderboard = query({
  args: { city: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (
      args.city !== undefined &&
      !KAZAKHSTAN_CITIES.includes(args.city as KazakhstanCity)
    ) {
      throw new Error("Unsupported city.");
    }

    const profiles =
      args.city === undefined
        ? await ctx.db.query("profiles").collect()
        : await ctx.db
            .query("profiles")
            .withIndex("by_city_rating", (q) => q.eq("city", args.city))
            .collect();

    return profiles
      .sort((left, right) => right.rating - left.rating)
      .slice(0, 50)
      .map((profile) => ({
        ...profile,
        winRatio:
          profile.matchesPlayed === 0
            ? 0
            : profile.seriesWins / profile.matchesPlayed,
      }));
  },
});

export const buyProfileFrame = mutation({
  args: { frameId: v.id("profileFrames") },
  handler: async (ctx, { frameId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    const profile = await ensureProfile(ctx, {
      userId: identity.tokenIdentifier,
      username: identity.name ?? identity.nickname ?? identity.email ?? "Player",
    });
    const frame = await mustGet(ctx, frameId);
    const existing = await ctx.db
      .query("profileFramePurchases")
      .withIndex("by_user", (q) => q.eq("userId", identity.tokenIdentifier))
      .collect();
    const alreadyPurchased = existing.some((purchase) => purchase.frameId === frameId);
    if (alreadyPurchased) {
      await ctx.db.patch(profile._id, { selectedFrameId: frameId });
      return { selected: true };
    }
    const unlock = canUnlockProfileFrame({
      alreadyPurchased,
      frameCostXp: frame.costXp,
      profileXp: profile.xp,
    });
    if (!unlock.ok) {
      throw new Error(`Not enough XP. Missing ${unlock.missingXp} XP.`);
    }
    await ctx.db.insert("profileFramePurchases", {
      userId: identity.tokenIdentifier,
      frameId,
      purchasedAt: Date.now(),
    });
    await ctx.db.patch(profile._id, {
      xp: profile.xp - unlock.costXp,
      selectedFrameId: frameId,
      updatedAt: Date.now(),
    });
    return { purchased: true };
  },
});

export const getMyDefaultSkins = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      return {};
    }
    const profile = await getProfileByUserId(ctx, identity.tokenIdentifier);
    return profile?.defaultSkins ?? {};
  },
});

export const setDefaultSkin = mutation({
  args: {
    pieceType: v.string(),
    imageUrl: v.string(),
  },
  handler: async (ctx, { pieceType, imageUrl }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    const profile = await ensureProfile(ctx, {
      userId: identity.tokenIdentifier,
      username: identity.name ?? identity.nickname ?? identity.email ?? "Player",
    });
    const current = profile.defaultSkins ?? {};
    await ctx.db.patch(profile._id, {
      defaultSkins: { ...current, [pieceType]: imageUrl },
      updatedAt: Date.now(),
    });
    return { ok: true };
  },
});

export const ensureStarterProfileFrameCatalog = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("profileFrames").collect();
    let updated = 0;

    for (const starter of getStarterProfileFrameCatalog()) {
      const match = existing.find(
        (frame) =>
          frame.catalogKey === starter.catalogKey ||
          frame.frameName === starter.frameName,
      );
      if (match === undefined) {
        continue;
      }
      const patch: Partial<Doc<"profileFrames">> = {};
      if (match.catalogKey !== starter.catalogKey) patch.catalogKey = starter.catalogKey;
      if (match.costXp !== starter.costXp) patch.costXp = starter.costXp;
      if (match.tier !== starter.tier) patch.tier = starter.tier;
      if (match.sortOrder !== starter.sortOrder) patch.sortOrder = starter.sortOrder;
      if (match.imageUrl !== starter.imageUrl) patch.imageUrl = starter.imageUrl;
      if (Object.keys(patch).length > 0) {
        await ctx.db.patch(match._id, patch);
        updated++;
      }
    }

    const creates = planProfileFrameCatalogCreates(existing);
    for (const frame of creates) {
      await ctx.db.insert("profileFrames", {
        ...frame,
        createdAt: Date.now(),
      });
    }
    return { created: creates.length, updated };
  },
});

export const createGeneratedProfileFrame = internalMutation({
  args: {
    ownerUserId: v.optional(v.string()),
    frameName: v.string(),
    costXp: v.number(),
    prompt: v.string(),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("profileFrames", {
      ownerUserId: args.ownerUserId,
      tier: "xp",
      sortOrder: 1000,
      frameName: args.frameName,
      costXp: args.costXp,
      prompt: args.prompt,
      imageUrl: args.imageUrl,
      storageId: args.storageId,
      createdAt: Date.now(),
    });
  },
});

async function getFrameCatalog(ctx: QueryCtx, userId: string) {
  const frames = await ctx.db.query("profileFrames").collect();
  return frames
    .filter(
      (frame) =>
        frame.ownerUserId === undefined || frame.ownerUserId === userId,
    )
    .sort((left, right) => {
      const leftOrder = left.sortOrder ?? 10_000;
      const rightOrder = right.sortOrder ?? 10_000;
      if (leftOrder !== rightOrder) return leftOrder - rightOrder;
      return left.frameName.localeCompare(right.frameName);
    });
}

async function ensureProfile(
  ctx: MutationCtx,
  user: { userId: string; username: string },
) {
  const existing = await getProfileByUserId(ctx, user.userId);
  if (existing !== null) {
    return existing;
  }

  const now = Date.now();
  const id = await ctx.db.insert("profiles", {
    userId: user.userId,
    username: user.username,
    city: KAZAKHSTAN_CITIES[0],
    rating: DEFAULT_ELO,
    xp: 0,
    hoursPlayedMs: 0,
    matchesPlayed: 0,
    seriesWins: 0,
    tournamentsPlayed: 0,
    tournamentsWon: 0,
    createdAt: now,
    updatedAt: now,
  });
  return await mustGet(ctx, id);
}

async function getProfileByUserId(
  ctx: QueryCtx | MutationCtx,
  userId: string,
) {
  return await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

async function mustGet<TableName extends keyof DocByTableName>(
  ctx: QueryCtx | MutationCtx,
  id: Id<TableName>,
): Promise<Doc<TableName>> {
  const document = await ctx.db.get(id);
  if (document === null) {
    throw new Error("Document not found.");
  }
  return document;
}

type DocByTableName = {
  profiles: Doc<"profiles">;
  profileFrames: Doc<"profileFrames">;
};

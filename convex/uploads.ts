import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { canUploadCustomFigure } from "./lib/progression";

const pieceType = v.union(
  v.literal("pawn"),
  v.literal("knight"),
  v.literal("bishop"),
  v.literal("rook"),
  v.literal("queen"),
  v.literal("king"),
);

const allowedContentTypes = new Set(["image/png", "image/webp", "image/jpeg"]);

export const getMyFigureSkins = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      return [];
    }
    return await ctx.db
      .query("figureSkins")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", identity.tokenIdentifier))
      .collect();
  },
});

export const generateFigureUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", identity.tokenIdentifier))
      .unique();
    if (!canUploadCustomFigure(subscription?.status)) {
      throw new Error("An active subscription is required for custom uploads.");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveUploadedFigureSkin = mutation({
  args: {
    pieceType,
    skinName: v.string(),
    storageId: v.id("_storage"),
    contentType: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required.");
    }
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", identity.tokenIdentifier))
      .unique();
    if (!canUploadCustomFigure(subscription?.status)) {
      throw new Error("An active subscription is required for custom uploads.");
    }
    if (!allowedContentTypes.has(args.contentType)) {
      throw new Error("Only PNG, WebP, and JPEG uploads are supported.");
    }

    const imageUrl = await ctx.storage.getUrl(args.storageId);
    return await ctx.db.insert("figureSkins", {
      ownerUserId: identity.tokenIdentifier,
      pieceType: args.pieceType,
      skinName: args.skinName.trim(),
      storageId: args.storageId,
      imageUrl: imageUrl ?? undefined,
      source: "upload",
      createdAt: Date.now(),
    });
  },
});

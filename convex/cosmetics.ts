"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import {
  generatePieceSkinPrompt,
  generateScenePrompt,
} from "./lib/cosmetics";

const pieceType = v.union(
  v.literal("pawn"),
  v.literal("knight"),
  v.literal("bishop"),
  v.literal("rook"),
  v.literal("queen"),
  v.literal("king"),
);

const rarity = v.union(
  v.literal("common"),
  v.literal("rare"),
  v.literal("epic"),
  v.literal("legendary"),
);

export const generateCosmeticAsset = action({
  args: {
    kind: v.union(v.literal("piece"), v.literal("scene")),
    pieceType: v.optional(pieceType),
    scene: v.optional(
      v.union(
        v.literal("landingHero"),
        v.literal("shopCard"),
        v.literal("championTrophy"),
        v.literal("battleArena"),
      ),
    ),
    skinName: v.string(),
    theme: v.string(),
    rarity,
  },
  handler: async (_ctx, args) => {
    const prompt =
      args.kind === "piece" && args.pieceType !== undefined
        ? generatePieceSkinPrompt(args.pieceType, args.theme, args.rarity)
        : generateScenePrompt(args.scene ?? "landingHero");

    const env = (globalThis as unknown as {
      process?: { env?: Record<string, string | undefined> };
    }).process?.env;
    const generationEnabled = env?.OPENAI_IMAGE_GENERATION_ENABLED === "true";

    if (!generationEnabled) {
      return {
        generated: false,
        skinName: args.skinName,
        prompt,
        imageUrl:
          args.kind === "piece" && args.pieceType !== undefined
            ? `/royale-assets/pieces/${args.pieceType}.png`
            : "/royale-assets/hero.png",
        note: "Server-side OpenAI image generation is disabled. Set OPENAI_IMAGE_GENERATION_ENABLED=true and OPENAI_API_KEY to replace this mock URL.",
      };
    }

    return {
      generated: false,
      skinName: args.skinName,
      prompt,
      imageUrl:
        args.kind === "piece" && args.pieceType !== undefined
          ? `/royale-assets/pieces/${args.pieceType}.png`
          : "/royale-assets/hero.png",
      note: "OpenAI image generation placeholder is server-only and ready for storage wiring.",
    };
  },
});

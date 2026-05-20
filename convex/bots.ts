"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { createDeterministicBotPlan, parseBotPlan } from "./lib/bots";

const DEFAULT_MODEL = "stepfun/step-3.5-flash";
const FALLBACK_MODEL = "openai/gpt-oss-120b";

export const addBotToSession = action({
  args: {
    sessionId: v.id("sessions"),
    difficulty: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<unknown> => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required to add bots.");
    }

    const config = await ctx.runQuery(internal.royale.getBotSessionConfig, {
      sessionId: args.sessionId,
    });
    const plan =
      (await requestBotPlan(args.difficulty ?? "balanced", config.startingBudget)) ??
      createDeterministicBotPlan({ budget: config.startingBudget });

    return await ctx.runMutation(internal.royale.createBotPlayerFromPlan, {
      sessionId: args.sessionId,
      hostUserId: identity.tokenIdentifier,
      username: `Bot ${Math.floor(Math.random() * 900 + 100)}`,
      difficulty: args.difficulty ?? "balanced",
      plan,
    });
  },
});

async function requestBotPlan(difficulty: string, budget: number) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (apiKey === undefined || apiKey.trim() === "") {
    return null;
  }

  const prompt = [
    "Create a legal auto-battle chess bot setup for Chess Royale.",
    `Budget: ${budget}. Required king on local rank 1.`,
    "Purchases can only be pawn, knight, bishop, rook, queen.",
    "Placements use local squares a1-h2; pawns on rank 2; king on rank 1; other pieces on ranks 1-2.",
    `Difficulty/style: ${difficulty}.`,
    'Return only JSON: {"purchases":["queen"],"placements":[{"type":"king","localSquare":"e1"}]}',
  ].join("\n");

  for (const model of [DEFAULT_MODEL, FALLBACK_MODEL]) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.SITE_URL ?? "http://localhost:5173",
          "X-OpenRouter-Title": "Chess Royale",
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content:
                "You return compact valid JSON for a game bot setup. No markdown.",
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.4,
          max_tokens: 350,
        }),
      });
      if (!response.ok) {
        continue;
      }
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (content === undefined) {
        continue;
      }
      const parsed = parseBotPlan(content);
      if (parsed !== null) {
        return parsed;
      }
    } catch {
      continue;
    }
  }

  return null;
}

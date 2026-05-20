import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const sessionStatus = v.union(
  v.literal("waiting"),
  v.literal("ready"),
  v.literal("in_progress"),
  v.literal("finished"),
);

const gamePhase = v.union(
  v.literal("lobby"),
  v.literal("preparation"),
  v.literal("match"),
  v.literal("round_result"),
  v.literal("next_round"),
  v.literal("finished"),
);

const pieceType = v.union(
  v.literal("pawn"),
  v.literal("knight"),
  v.literal("bishop"),
  v.literal("rook"),
  v.literal("queen"),
  v.literal("king"),
);

const matchStatus = v.union(
  v.literal("pending"),
  v.literal("running"),
  v.literal("finished"),
  v.literal("forfeited"),
);

const resultReason = v.union(
  v.literal("checkmate"),
  v.literal("stalemate"),
  v.literal("draw"),
  v.literal("threefold_repetition"),
  v.literal("fifty_move_rule"),
  v.literal("insufficient_material"),
  v.literal("max_plies"),
  v.literal("timeout"),
  v.literal("resignation"),
  v.literal("forfeit"),
  v.literal("material_tiebreak"),
  v.literal("coin_flip"),
);

const bestOf = v.union(v.literal(1), v.literal(3), v.literal(5));

const subscriptionStatus = v.union(
  v.literal("incomplete"),
  v.literal("incomplete_expired"),
  v.literal("trialing"),
  v.literal("active"),
  v.literal("past_due"),
  v.literal("canceled"),
  v.literal("unpaid"),
  v.literal("paused"),
);

export default defineSchema({
  sessions: defineTable({
    code: v.string(),
    roomName: v.string(),
    hostId: v.string(),
    maxPlayers: v.number(),
    bestOf: v.optional(bestOf),
    finalBestOf: v.optional(v.literal(1)),
    botCount: v.optional(v.number()),
    startingBudget: v.number(),
    status: sessionStatus,
    currentPhase: gamePhase,
    currentRound: v.number(),
    championId: v.optional(v.id("players")),
    createdAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_host", ["hostId"]),

  players: defineTable({
    sessionId: v.id("sessions"),
    userId: v.optional(v.string()),
    username: v.string(),
    budget: v.number(),
    isEliminated: v.boolean(),
    isConnected: v.boolean(),
    disconnectedAt: v.optional(v.number()),
    wins: v.number(),
    roundNumber: v.number(),
    currentMatchId: v.optional(v.id("matches")),
    currentSeriesId: v.optional(v.id("series")),
    guestTokenHash: v.optional(v.string()),
    isHost: v.boolean(),
    isBot: v.optional(v.boolean()),
    botDifficulty: v.optional(v.string()),
    city: v.optional(v.string()),
    setupLocked: v.boolean(),
    joinedAt: v.number(),
  })
    .index("by_session", ["sessionId"])
    .index("by_session_connected", ["sessionId", "isConnected"]),

  pieces: defineTable({
    sessionId: v.id("sessions"),
    ownerId: v.id("players"),
    type: pieceType,
    cost: v.number(),
    localSquare: v.optional(v.string()),
    isPlaced: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_session", ["sessionId"]),

  matches: defineTable({
    sessionId: v.id("sessions"),
    seriesId: v.optional(v.id("series")),
    roundNumber: v.number(),
    gameNumber: v.optional(v.number()),
    bestOf: v.optional(bestOf),
    whiteSeriesWins: v.optional(v.number()),
    blackSeriesWins: v.optional(v.number()),
    playerWhiteId: v.id("players"),
    playerBlackId: v.id("players"),
    winnerId: v.optional(v.id("players")),
    loserId: v.optional(v.id("players")),
    status: matchStatus,
    fen: v.optional(v.string()),
    ply: v.number(),
    moveHistory: v.array(v.string()),
    positionHistory: v.optional(v.array(v.string())),
    resultReason: v.optional(resultReason),
    scheduledFunctionId: v.optional(v.id("_scheduled_functions")),
    createdAt: v.number(),
    finishedAt: v.optional(v.number()),
  })
    .index("by_session", ["sessionId"])
    .index("by_session_round", ["sessionId", "roundNumber"])
    .index("by_series", ["seriesId"]),

  series: defineTable({
    sessionId: v.id("sessions"),
    roundNumber: v.number(),
    playerWhiteId: v.id("players"),
    playerBlackId: v.id("players"),
    winnerId: v.optional(v.id("players")),
    loserId: v.optional(v.id("players")),
    status: matchStatus,
    bestOf,
    whiteWins: v.number(),
    blackWins: v.number(),
    currentMatchId: v.optional(v.id("matches")),
    matchIds: v.array(v.id("matches")),
    createdAt: v.number(),
    finishedAt: v.optional(v.number()),
  })
    .index("by_session", ["sessionId"])
    .index("by_session_round", ["sessionId", "roundNumber"]),

  brackets: defineTable({
    sessionId: v.id("sessions"),
    rounds: v.array(
      v.object({
        roundNumber: v.number(),
        matchIds: v.array(v.id("matches")),
        seriesIds: v.optional(v.array(v.id("series"))),
        byePlayerIds: v.optional(v.array(v.id("players"))),
      }),
    ),
    matches: v.array(v.id("matches")),
    seriesIds: v.optional(v.array(v.id("series"))),
    championId: v.optional(v.id("players")),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),

  sessionEvents: defineTable({
    sessionId: v.id("sessions"),
    type: v.string(),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),

  cosmeticAssets: defineTable({
    kind: v.union(v.literal("piece"), v.literal("scene")),
    pieceType: v.optional(pieceType),
    skinName: v.string(),
    theme: v.string(),
    rarity: v.union(
      v.literal("common"),
      v.literal("rare"),
      v.literal("epic"),
      v.literal("legendary"),
    ),
    prompt: v.string(),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  })
    .index("by_kind", ["kind"])
    .index("by_piece", ["pieceType"]),

  profiles: defineTable({
    userId: v.string(),
    username: v.string(),
    city: v.optional(v.string()),
    rating: v.number(),
    xp: v.number(),
    hoursPlayedMs: v.number(),
    matchesPlayed: v.number(),
    seriesWins: v.number(),
    tournamentsPlayed: v.number(),
    tournamentsWon: v.number(),
    selectedFrameId: v.optional(v.id("profileFrames")),
    defaultSkins: v.optional(v.record(v.string(), v.string())),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_city_rating", ["city", "rating"]),

  matchHistory: defineTable({
    userId: v.string(),
    sessionId: v.id("sessions"),
    matchId: v.id("matches"),
    opponentName: v.string(),
    result: v.union(v.literal("win"), v.literal("loss")),
    ratingBefore: v.number(),
    ratingAfter: v.number(),
    xpAwarded: v.number(),
    durationMs: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_session", ["sessionId"]),

  subscriptions: defineTable({
    userId: v.string(),
    stripeCustomerId: v.string(),
    stripeSubscriptionId: v.optional(v.string()),
    status: subscriptionStatus,
    currentPeriodEnd: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_customer", ["stripeCustomerId"])
    .index("by_subscription", ["stripeSubscriptionId"]),

  figureSkins: defineTable({
    ownerUserId: v.string(),
    pieceType,
    skinName: v.string(),
    storageId: v.optional(v.id("_storage")),
    imageUrl: v.optional(v.string()),
    source: v.union(v.literal("upload"), v.literal("generated")),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_piece", ["pieceType"]),

  profileFrames: defineTable({
    ownerUserId: v.optional(v.string()),
    catalogKey: v.optional(v.string()),
    frameName: v.string(),
    costXp: v.number(),
    tier: v.optional(v.union(v.literal("free"), v.literal("xp"))),
    sortOrder: v.optional(v.number()),
    prompt: v.string(),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerUserId"]),

  profileFramePurchases: defineTable({
    userId: v.string(),
    frameId: v.id("profileFrames"),
    purchasedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_frame", ["frameId"]),
});

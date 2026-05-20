import { Chess } from "chess.js";
import { v } from "convex/values";
import {
  internalQuery,
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  PIECE_PRICES,
  applyEngineMoveState,
  buildMatchFen,
  clearRosterPlacements,
  hashGuestToken,
  materialValueFromFen,
  rewardForWin,
  validateSetup,
  type PieceType,
  type LocalSquare,
  type RosterPiece,
} from "./lib/royale";
import { getStarterCosmeticAssets } from "./lib/cosmetics";
import {
  generatePlayoffRound,
  getBestOfForStage,
  isSupportedBestOf,
  isSupportedPlayerCount,
  resolveSeries,
  type BestOf,
} from "./lib/tournament";
import {
  DEFAULT_ELO,
  KAZAKHSTAN_CITIES,
  applyEloResult,
  calculateMatchXp,
} from "./lib/progression";
import {
  resolveSelectedFrameForUser,
  type SelectedProfileFrame,
} from "./lib/profileFrames";

const ENGINE_MOVE_DELAY_MS = 400;
const DISCONNECT_TIMEOUT_MS = 60_000;
const MAX_PLIES = 240;

const pieceTypeValidator = v.union(
  v.literal("pawn"),
  v.literal("knight"),
  v.literal("bishop"),
  v.literal("rook"),
  v.literal("queen"),
);

const rosterPieceTypeValidator = v.union(
  v.literal("pawn"),
  v.literal("knight"),
  v.literal("bishop"),
  v.literal("rook"),
  v.literal("queen"),
  v.literal("king"),
);

const localSquareValidator = v.string();

const bestOfValidator = v.union(v.literal(1), v.literal(3), v.literal(5));


export const getSessionByCode = query({
  args: { inviteCode: v.string() },
  handler: async (ctx, { inviteCode }) => {
    const session = await getSessionByInviteCode(ctx, inviteCode);
    if (session === null) {
      return null;
    }

    const players = await ctx.db
      .query("players")
      .withIndex("by_session", (q) => q.eq("sessionId", session._id))
      .collect();

    const selectedFrameByPlayerId = await getSelectedFrameMap(ctx, players);

    return {
      session,
      players: players.map((player) =>
        publicPlayer(player, selectedFrameByPlayerId.get(player._id)),
      ),
    };
  },
});

export const getSessionSnapshot = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.db.get(sessionId);
    if (session === null) {
      return null;
    }

    const players = await getSessionPlayers(ctx, sessionId);
    const matches = await ctx.db
      .query("matches")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .collect();
    const series = await ctx.db
      .query("series")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .collect();
    const events = await ctx.db
      .query("sessionEvents")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .order("desc")
      .take(20);
    const bracket = await ctx.db
      .query("brackets")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .unique();

    const selectedFrameByPlayerId = await getSelectedFrameMap(ctx, players);

    return {
      session,
      players: players.map((player) =>
        publicPlayer(player, selectedFrameByPlayerId.get(player._id)),
      ),
      matches,
      series,
      bracket,
      events,
    };
  },
});

export const getPlayerSnapshot = query({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const player = await ctx.db.get(args.playerId);
    if (player === null || player.sessionId !== args.sessionId) {
      throw new Error("Player not found.");
    }

    if (player.isHost) {
      await assertHostIdentity(ctx, args.sessionId);
    } else if (args.guestToken === undefined) {
      throw new Error("Guest token is required.");
    } else {
      await assertGuestToken(player, args.guestToken);
    }

    const session = await mustGet(ctx, args.sessionId);
    const pieces = await getPlayerPieces(ctx, args.playerId);
    const match =
      player.currentMatchId === undefined
        ? null
        : await ctx.db.get(player.currentMatchId);

    return {
      session,
      player,
      pieces,
      match,
    };
  },
});

export const getMatchSnapshot = query({
  args: { matchId: v.id("matches") },
  handler: async (ctx, { matchId }) => {
    const match = await ctx.db.get(matchId);
    if (match === null) {
      return null;
    }

    const [session, series, white, black, winner, loser] = await Promise.all([
      ctx.db.get(match.sessionId),
      match.seriesId === undefined ? null : ctx.db.get(match.seriesId),
      ctx.db.get(match.playerWhiteId),
      ctx.db.get(match.playerBlackId),
      match.winnerId === undefined ? null : ctx.db.get(match.winnerId),
      match.loserId === undefined ? null : ctx.db.get(match.loserId),
    ]);

    const matchPlayers = [white, black, winner, loser].filter(
      (player): player is Doc<"players"> => player !== null,
    );
    const selectedFrameByPlayerId = await getSelectedFrameMap(ctx, matchPlayers);

    return {
      match,
      series,
      session,
      white:
        white === null
          ? null
          : publicPlayer(white, selectedFrameByPlayerId.get(white._id)),
      black:
        black === null
          ? null
          : publicPlayer(black, selectedFrameByPlayerId.get(black._id)),
      winner:
        winner === null
          ? null
          : publicPlayer(winner, selectedFrameByPlayerId.get(winner._id)),
      loser:
        loser === null
          ? null
          : publicPlayer(loser, selectedFrameByPlayerId.get(loser._id)),
    };
  },
});

export const getBracketSnapshot = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.db.get(sessionId);
    if (session === null) {
      return null;
    }

    const [players, bracket, matches, series] = await Promise.all([
      getSessionPlayers(ctx, sessionId),
      ctx.db
        .query("brackets")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
        .unique(),
      ctx.db
        .query("matches")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
        .collect(),
      ctx.db
        .query("series")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
        .collect(),
    ]);

    const selectedFrameByPlayerId = await getSelectedFrameMap(ctx, players);
    const champion =
      session.championId === undefined
        ? null
        : publicPlayer(
            await mustGet(ctx, session.championId),
            selectedFrameByPlayerId.get(session.championId),
          );

    return {
      session,
      bracket,
      players: players.map((player) =>
        publicPlayer(player, selectedFrameByPlayerId.get(player._id)),
      ),
      matches,
      series,
      champion,
    };
  },
});

export const getCosmeticAssets = query({
  args: {},
  handler: async (ctx) => {
    const storedAssets = await ctx.db.query("cosmeticAssets").collect();
    if (storedAssets.length > 0) {
      return storedAssets;
    }

    return getStarterCosmeticAssets();
  },
});

export const getBotSessionConfig = internalQuery({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await mustGet(ctx, sessionId);
    return {
      startingBudget: session.startingBudget,
    };
  },
});

export const createSession = mutation({
  args: {
    roomName: v.string(),
    maxPlayers: v.number(),
    bestOf: v.optional(bestOfValidator),
    startingBudget: v.number(),
    inviteCode: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Authentication is required to create a room.");
    }

    const bestOf = args.bestOf ?? 3;
    assertSessionConfig(args.maxPlayers, args.startingBudget, args.inviteCode, bestOf);

    const existing = await getSessionByInviteCode(ctx, args.inviteCode);
    if (existing !== null) {
      throw new Error("Invite code is already in use.");
    }

    const now = Date.now();
    const sessionId = await ctx.db.insert("sessions", {
      code: args.inviteCode,
      roomName: args.roomName.trim(),
      hostId: identity.tokenIdentifier,
      maxPlayers: args.maxPlayers,
      bestOf,
      finalBestOf: 1,
      botCount: 0,
      startingBudget: args.startingBudget,
      status: "waiting",
      currentPhase: "lobby",
      currentRound: 0,
      createdAt: now,
    });

    const playerId = await ctx.db.insert("players", {
      sessionId,
      userId: identity.tokenIdentifier,
      username:
        identity.name ?? identity.nickname ?? identity.email ?? "Room Host",
      budget: args.startingBudget,
      isEliminated: false,
      isConnected: true,
      wins: 0,
      roundNumber: 0,
      isHost: true,
      isBot: false,
      setupLocked: false,
      joinedAt: now,
    });

    await createKing(ctx, sessionId, playerId, now);
    await ensureProfile(ctx, {
      userId: identity.tokenIdentifier,
      username: identity.name ?? identity.nickname ?? identity.email ?? "Room Host",
    });

    return { sessionId, playerId, inviteCode: args.inviteCode };
  },
});

export const joinSession = mutation({
  args: {
    inviteCode: v.string(),
    username: v.string(),
    guestToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await getSessionByInviteCode(ctx, args.inviteCode);
    if (session === null) {
      throw new Error("Session not found.");
    }
    if (session.status !== "waiting" && session.status !== "ready") {
      throw new Error("Session is not accepting players.");
    }

    const players = await getSessionPlayers(ctx, session._id);
    if (players.length >= session.maxPlayers) {
      throw new Error("Session is full.");
    }

    const now = Date.now();
    const playerId = await ctx.db.insert("players", {
      sessionId: session._id,
      username: args.username.trim(),
      budget: session.startingBudget,
      isEliminated: false,
      isConnected: true,
      wins: 0,
      roundNumber: 0,
      guestTokenHash: await hashGuestToken(session._id, args.guestToken),
      isHost: false,
      isBot: false,
      setupLocked: false,
      joinedAt: now,
    });

    await createKing(ctx, session._id, playerId, now);

    const nextCount = players.length + 1;
    await ctx.db.patch(session._id, {
      status: nextCount === session.maxPlayers ? "ready" : "waiting",
    });

    return { sessionId: session._id, playerId };
  },
});

export const createBotPlayerFromPlan = internalMutation({
  args: {
    sessionId: v.id("sessions"),
    hostUserId: v.string(),
    username: v.string(),
    difficulty: v.string(),
    plan: v.object({
      purchases: v.array(pieceTypeValidator),
      placements: v.array(
        v.object({
          type: rosterPieceTypeValidator,
          localSquare: localSquareValidator,
        }),
      ),
    }),
  },
  handler: async (ctx, args) => {
    const session = await mustGet(ctx, args.sessionId);
    if (session.hostId !== args.hostUserId) {
      throw new Error("Host permission is required.");
    }
    if (session.status !== "waiting" && session.status !== "ready") {
      throw new Error("Bots can only be added before the game starts.");
    }

    const players = await getSessionPlayers(ctx, session._id);
    if (players.length >= session.maxPlayers) {
      throw new Error("Session is full.");
    }

    const now = Date.now();
    const spent = args.plan.purchases.reduce(
      (total, type) => total + PIECE_PRICES[type],
      0,
    );
    if (spent > session.startingBudget) {
      throw new Error("Bot plan exceeds starting budget.");
    }

    const playerId = await ctx.db.insert("players", {
      sessionId: session._id,
      username: args.username.trim(),
      budget: session.startingBudget - spent,
      isEliminated: false,
      isConnected: true,
      wins: 0,
      roundNumber: 0,
      isHost: false,
      isBot: true,
      botDifficulty: args.difficulty,
      setupLocked: false,
      joinedAt: now,
    });

    const placementByType = new Map<PieceType, LocalSquare[]>();
    for (const placement of args.plan.placements) {
      const placements = placementByType.get(placement.type as PieceType) ?? [];
      placements.push(placement.localSquare as LocalSquare);
      placementByType.set(placement.type as PieceType, placements);
    }

    await createBotPiece(ctx, session._id, playerId, "king", now, placementByType);
    for (const type of args.plan.purchases) {
      await createBotPiece(ctx, session._id, playerId, type, now, placementByType);
    }

    const validation = validateSetup(
      (await getPlayerPieces(ctx, playerId)).map(toRosterPiece),
    );
    if (!validation.ok) {
      throw new Error(validation.errors.join(" "));
    }

    const nextCount = players.length + 1;
    await ctx.db.patch(session._id, {
      status: nextCount === session.maxPlayers ? "ready" : "waiting",
      botCount: (session.botCount ?? 0) + 1,
    });

    return { playerId };
  },
});

export const rejoinSession = mutation({
  args: {
    inviteCode: v.string(),
    playerId: v.id("players"),
    guestToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await getSessionByInviteCode(ctx, args.inviteCode);
    if (session === null) {
      throw new Error("Session not found.");
    }

    const player = await ctx.db.get(args.playerId);
    if (player === null || player.sessionId !== session._id) {
      throw new Error("Player not found.");
    }

    await assertGuestToken(player, args.guestToken);
    await ctx.db.patch(player._id, {
      isConnected: true,
      disconnectedAt: undefined,
    });

    return {
      session,
      player: await ctx.db.get(player._id),
      pieces: await getPlayerPieces(ctx, player._id),
      match:
        player.currentMatchId === undefined
          ? null
          : await ctx.db.get(player.currentMatchId),
    };
  },
});

export const leaveSession = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const session = await mustGet(ctx, args.sessionId);
    const player = await mustGet(ctx, args.playerId);
    if (player.sessionId !== session._id) {
      throw new Error("Player is not in this session.");
    }

    await assertPlayerAccess(ctx, session._id, player, args.guestToken);

    if (session.status === "waiting" || session.status === "ready") {
      const pieces = await getPlayerPieces(ctx, player._id);
      for (const piece of pieces) {
        await ctx.db.delete(piece._id);
      }
      await ctx.db.delete(player._id);

      const remaining = (await getSessionPlayers(ctx, session._id)).filter(
        (sessionPlayer) => sessionPlayer._id !== player._id,
      );
      await ctx.db.patch(session._id, {
        status: remaining.length === session.maxPlayers ? "ready" : "waiting",
      });
      return { left: true, mode: "removed" };
    }

    const disconnectedAt = Date.now();
    await ctx.db.patch(player._id, {
      isConnected: false,
      disconnectedAt,
    });
    await ctx.scheduler.runAfter(
      DISCONNECT_TIMEOUT_MS,
      internal.royale.forfeitDisconnectedPlayer,
      {
        sessionId: session._id,
        playerId: player._id,
        disconnectedAt,
      },
    );
    return { left: true, mode: "disconnected" };
  },
});

export const startGame = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await assertHostIdentity(ctx, sessionId);
    if (session.status !== "ready") {
      throw new Error("Session must be ready before starting.");
    }

    const players = await getSessionPlayers(ctx, sessionId);
    if (
      players.length !== session.maxPlayers ||
      !isSupportedPlayerCount(players.length)
    ) {
      throw new Error("A full even player count from 2 to 16 is required.");
    }

    const round = generatePlayoffRound(players.map((player) => player._id));
    const matchIds: Id<"matches">[] = [];
    const seriesIds: Id<"series">[] = [];
    const now = Date.now();
    const roundBestOf = getBestOfForStage({
      activePlayers: players.length,
      roomBestOf: (session.bestOf ?? 3) as BestOf,
    });

    for (const byePlayerId of round.byes) {
      await ctx.db.patch(byePlayerId, {
        currentMatchId: undefined,
        currentSeriesId: undefined,
        roundNumber: 1,
        setupLocked: false,
      });
    }

    for (const pair of round.pairs) {
      const created = await createSeriesWithFirstMatch(ctx, {
        sessionId,
        roundNumber: 1,
        playerWhiteId: pair.playerWhiteId,
        playerBlackId: pair.playerBlackId,
        bestOf: roundBestOf,
        now,
      });
      seriesIds.push(created.seriesId);
      matchIds.push(created.matchId);
    }

    await ctx.db.insert("brackets", {
      sessionId,
      rounds: [
        {
          roundNumber: 1,
          matchIds,
          seriesIds,
          byePlayerIds: round.byes,
        },
      ],
      matches: matchIds,
      seriesIds,
      createdAt: now,
    });

    await ctx.db.patch(sessionId, {
      status: "in_progress",
      currentPhase: "preparation",
      currentRound: 1,
    });

    return { matchIds };
  },
});

export const buyPiece = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
    type: pieceTypeValidator,
  },
  handler: async (ctx, args) => {
    const { player, session } = await assertActivePlayerMutation(ctx, args);
    if (player.setupLocked) {
      throw new Error("Cannot buy pieces after locking setup.");
    }
    const canBuyPhase =
      session.currentPhase === "lobby" ||
      session.currentPhase === "preparation" ||
      session.currentPhase === "round_result";
    if (!canBuyPhase) {
      throw new Error("Pieces can only be bought before matches.");
    }
    if (player.currentMatchId !== undefined) {
      const match = await ctx.db.get(player.currentMatchId);
      if (match !== null && match.status === "running") {
        throw new Error("Cannot buy pieces during an active match.");
      }
    }

    const cost = PIECE_PRICES[args.type];
    if (player.budget < cost) {
      throw new Error("Not enough budget.");
    }

    const pieceId = await ctx.db.insert("pieces", {
      sessionId: session._id,
      ownerId: player._id,
      type: args.type,
      cost,
      isPlaced: false,
      createdAt: Date.now(),
    });

    await ctx.db.patch(player._id, { budget: player.budget - cost });
    return { pieceId, budget: player.budget - cost };
  },
});

export const placePiece = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
    pieceId: v.id("pieces"),
    localSquare: localSquareValidator,
  },
  handler: async (ctx, args) => {
    const { player } = await assertActivePlayerMutation(ctx, args);
    if (player.setupLocked) {
      throw new Error("Cannot place pieces after locking setup.");
    }

    const piece = await mustGet(ctx, args.pieceId);
    if (piece.ownerId !== player._id) {
      throw new Error("Cannot place a piece you do not own.");
    }

    const pieces = await getPlayerPieces(ctx, player._id);
    const candidate = pieces.map((ownedPiece) =>
      ownedPiece._id === piece._id
        ? {
            ...toRosterPiece(ownedPiece),
            localSquare: args.localSquare as LocalSquare,
            isPlaced: true,
          }
        : toRosterPiece(ownedPiece),
    );
    const validation = validateSetup(candidate);
    if (!validation.ok) {
      throw new Error(validation.errors.join(" "));
    }

    await ctx.db.patch(piece._id, {
      localSquare: args.localSquare,
      isPlaced: true,
    });
    return { ok: true };
  },
});

export const removePieceFromBoard = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
    pieceId: v.id("pieces"),
  },
  handler: async (ctx, args) => {
    const { player } = await assertActivePlayerMutation(ctx, args);
    if (player.setupLocked) {
      throw new Error("Cannot remove pieces after locking setup.");
    }

    const piece = await mustGet(ctx, args.pieceId);
    if (piece.ownerId !== player._id) {
      throw new Error("Cannot remove a piece you do not own.");
    }
    if (piece.type === "king") {
      throw new Error("The King cannot be removed.");
    }

    await ctx.db.patch(piece._id, {
      localSquare: undefined,
      isPlaced: false,
    });
    return { ok: true };
  },
});

export const validateBoard = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { player } = await assertActivePlayerMutation(ctx, args);
    return validateSetup((await getPlayerPieces(ctx, player._id)).map(toRosterPiece));
  },
});

export const lockSetup = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { player } = await assertActivePlayerMutation(ctx, args);
    const validation = validateSetup(
      (await getPlayerPieces(ctx, player._id)).map(toRosterPiece),
    );
    if (!validation.ok) {
      throw new Error(validation.errors.join(" "));
    }

    await ctx.db.patch(player._id, { setupLocked: true });

    if (player.currentMatchId !== undefined) {
      const match = await ctx.db.get(player.currentMatchId);
      if (match !== null && match.status === "pending") {
        const opponentId =
          match.playerWhiteId === player._id
            ? match.playerBlackId
            : match.playerWhiteId;
        const opponent = await mustGet(ctx, opponentId);
        if (opponent.setupLocked) {
          await ctx.scheduler.runAfter(0, internal.royale.startMatch, {
            matchId: match._id,
          });
        }
      }
    }

    return { ok: true };
  },
});

export const resignMatch = mutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    guestToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { player } = await assertActivePlayerMutation(ctx, args);
    if (player.currentMatchId === undefined) {
      throw new Error("Player is not in a match.");
    }

    const match = await mustGet(ctx, player.currentMatchId);
    if (match.status !== "running" && match.status !== "pending") {
      throw new Error("Match is not resignable.");
    }

    const opponentId =
      match.playerWhiteId === player._id ? match.playerBlackId : match.playerWhiteId;
    await finishMatchInTransaction(ctx, match._id, {
      winnerId: opponentId,
      loserId: player._id,
      reason: "resignation",
    });
    return { ok: true };
  },
});

export const getEngineInput = internalQuery({
  args: {
    matchId: v.id("matches"),
    expectedPly: v.number(),
  },
  handler: async (ctx, args) => {
    const match = await ctx.db.get(args.matchId);
    if (
      match === null ||
      match.status !== "running" ||
      match.ply !== args.expectedPly ||
      match.fen === undefined
    ) {
      return null;
    }

    const sideToMove = match.fen.split(" ")[1] === "b" ? "black" : "white";
    const activePlayerId =
      sideToMove === "white" ? match.playerWhiteId : match.playerBlackId;
    const opponentPlayerId =
      sideToMove === "white" ? match.playerBlackId : match.playerWhiteId;
    const [activePlayer, opponentPlayer] = await Promise.all([
      ctx.db.get(activePlayerId),
      ctx.db.get(opponentPlayerId),
    ]);

    return {
      matchId: match._id,
      expectedPly: match.ply,
      fen: match.fen,
      moveHistory: match.moveHistory,
      activeDifficulty: activePlayer?.isBot
        ? activePlayer.botDifficulty ?? "balanced"
        : "expert",
      opponentDifficulty: opponentPlayer?.isBot
        ? opponentPlayer.botDifficulty ?? "balanced"
        : "expert",
    };
  },
});

export const startMatch = internalMutation({
  args: { matchId: v.id("matches") },
  handler: async (ctx, { matchId }) => {
    const match = await mustGet(ctx, matchId);
    if (match.status !== "pending") {
      return { started: false };
    }

    const white = await mustGet(ctx, match.playerWhiteId);
    const black = await mustGet(ctx, match.playerBlackId);
    await ensureBotSetup(ctx, white);
    await ensureBotSetup(ctx, black);
    const refreshedWhite = await mustGet(ctx, match.playerWhiteId);
    const refreshedBlack = await mustGet(ctx, match.playerBlackId);
    if (!refreshedWhite.setupLocked || !refreshedBlack.setupLocked) {
      return { started: false };
    }

    const fen = buildMatchFen(
      (await getPlayerPieces(ctx, refreshedWhite._id)).map(toRosterPiece),
      (await getPlayerPieces(ctx, refreshedBlack._id)).map(toRosterPiece),
    );

    await ctx.db.patch(match._id, {
      status: "running",
      fen,
      ply: 0,
      moveHistory: [],
      positionHistory: [getPositionKey(fen)],
    });
    await ctx.db.patch(match.sessionId, { currentPhase: "match" });
    const scheduledFunctionId = await ctx.scheduler.runAfter(
      ENGINE_MOVE_DELAY_MS,
      internal.engine.playNextMove,
      { matchId: match._id, expectedPly: 0 },
    );
    await ctx.db.patch(match._id, { scheduledFunctionId });

    return { started: true, fen };
  },
});

export const applyEngineMove = internalMutation({
  args: {
    matchId: v.id("matches"),
    expectedPly: v.number(),
    move: v.string(),
  },
  handler: async (ctx, args) => {
    const match = await mustGet(ctx, args.matchId);
    if (match.status !== "running" || match.fen === undefined) {
      return { changed: false };
    }

    if (match.ply !== args.expectedPly) {
      return { changed: false };
    }

    const chess = new Chess(match.fen);
    const move = chess.move(args.move);
    const nextFen = chess.fen();
    const positionKey = getPositionKey(nextFen);
    const updated = applyEngineMoveState(
      {
        status: match.status,
        ply: match.ply,
        fen: match.fen,
        moveHistory: match.moveHistory,
        positionHistory: match.positionHistory,
      },
      {
        expectedPly: args.expectedPly,
        move: move.lan,
        nextFen,
        positionKey,
      },
    );

    if (!updated.changed) {
      return { changed: false };
    }

    await ctx.db.patch(match._id, {
      fen: updated.match.fen,
      ply: updated.match.ply,
      moveHistory: updated.match.moveHistory,
      positionHistory: updated.match.positionHistory,
    });

    const terminal = getTerminalResult(chess, updated.match.ply, {
      ...match,
      fen: updated.match.fen,
      moveHistory: updated.match.moveHistory,
      positionHistory: updated.match.positionHistory,
      ply: updated.match.ply,
    });
    if (terminal !== null) {
      await finishMatchInTransaction(ctx, match._id, terminal);
      return { changed: true, finished: true };
    }

    const scheduledFunctionId = await ctx.scheduler.runAfter(
      ENGINE_MOVE_DELAY_MS,
      internal.engine.playNextMove,
      { matchId: match._id, expectedPly: updated.match.ply },
    );
    await ctx.db.patch(match._id, { scheduledFunctionId });

    return { changed: true, finished: false };
  },
});

export const finishTerminalPosition = internalMutation({
  args: {
    matchId: v.id("matches"),
    expectedPly: v.number(),
  },
  handler: async (ctx, args) => {
    const match = await mustGet(ctx, args.matchId);
    if (
      match.status !== "running" ||
      match.ply !== args.expectedPly ||
      match.fen === undefined
    ) {
      return { finished: false };
    }

    const chess = new Chess(match.fen);
    const terminal = getTerminalResult(chess, match.ply, match);
    if (terminal === null) {
      return { finished: false };
    }

    await finishMatchInTransaction(ctx, match._id, terminal);
    return { finished: true };
  },
});

export const finishMatch = internalMutation({
  args: {
    matchId: v.id("matches"),
    winnerId: v.id("players"),
    loserId: v.id("players"),
    resultReason: v.union(
      v.literal("checkmate"),
      v.literal("timeout"),
      v.literal("resignation"),
      v.literal("forfeit"),
      v.literal("material_tiebreak"),
      v.literal("coin_flip"),
    ),
  },
  handler: async (ctx, args) => {
    await finishMatchInTransaction(ctx, args.matchId, {
      winnerId: args.winnerId,
      loserId: args.loserId,
      reason: args.resultReason,
    });
    return { ok: true };
  },
});

export const forfeitDisconnectedPlayer = internalMutation({
  args: {
    sessionId: v.id("sessions"),
    playerId: v.id("players"),
    disconnectedAt: v.number(),
  },
  handler: async (ctx, args) => {
    const player = await ctx.db.get(args.playerId);
    if (
      player === null ||
      player.sessionId !== args.sessionId ||
      player.isConnected ||
      player.disconnectedAt !== args.disconnectedAt ||
      player.isEliminated
    ) {
      return { forfeited: false };
    }

    if (player.currentMatchId !== undefined) {
      const match = await ctx.db.get(player.currentMatchId);
      if (match !== null && match.status !== "finished") {
        const opponentId =
          match.playerWhiteId === player._id
            ? match.playerBlackId
            : match.playerWhiteId;
        await finishMatchInTransaction(ctx, match._id, {
          winnerId: opponentId,
          loserId: player._id,
          reason: "forfeit",
        });
        return { forfeited: true };
      }
    }

    await ctx.db.patch(player._id, { isEliminated: true });
    await maybeFinishOrAdvanceRound(ctx, args.sessionId);
    return { forfeited: true };
  },
});

export const startNextRound = internalMutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    await startNextRoundInTransaction(ctx, sessionId);
    return { ok: true };
  },
});

export const finishGame = internalMutation({
  args: {
    sessionId: v.id("sessions"),
    championId: v.id("players"),
  },
  handler: async (ctx, args) => {
    await finishGameInTransaction(ctx, args.sessionId, args.championId);
    return { ok: true };
  },
});

async function finishMatchInTransaction(
  ctx: MutationCtx,
  matchId: Id<"matches">,
  result:
    | { winnerId: Id<"players">; loserId: Id<"players">; reason: ResultReason }
    | { reason: "stalemate" | "threefold_repetition" | "fifty_move_rule" | "insufficient_material" | "max_plies" | "draw" },
) {
  const match = await mustGet(ctx, matchId);
  if (match.status === "finished" || match.status === "forfeited") {
    return;
  }

  const resolved =
    "winnerId" in result
      ? result
      : resolveDrawByMaterial(match);

  if (match.seriesId !== undefined) {
    await finishSeriesGameInTransaction(ctx, match, resolved);
    return;
  }

  const winner = await mustGet(ctx, resolved.winnerId);
  const loser = await mustGet(ctx, resolved.loserId);
  const reward = rewardForWin(match.roundNumber);

  await ctx.db.patch(match._id, {
    status: resolved.reason === "forfeit" ? "forfeited" : "finished",
    winnerId: winner._id,
    loserId: loser._id,
    resultReason: resolved.reason,
    finishedAt: Date.now(),
  });
  await ctx.db.patch(winner._id, {
    budget: winner.budget + reward,
    wins: winner.wins + 1,
    currentMatchId: undefined,
    setupLocked: false,
  });
  await ctx.db.patch(loser._id, {
    isEliminated: true,
    currentMatchId: undefined,
    setupLocked: false,
  });

  await clearPlayerPlacements(ctx, winner._id);
  await clearPlayerPlacements(ctx, loser._id);
  await maybeFinishOrAdvanceRound(ctx, match.sessionId);
}

async function maybeFinishOrAdvanceRound(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
) {
  const activePlayers = (await getSessionPlayers(ctx, sessionId)).filter(
    (player) => !player.isEliminated,
  );
  if (activePlayers.length === 1) {
    await finishGameInTransaction(ctx, sessionId, activePlayers[0]._id);
    return;
  }

  const session = await mustGet(ctx, sessionId);
  const currentRoundSeries = await ctx.db
    .query("series")
    .withIndex("by_session_round", (q) =>
      q.eq("sessionId", sessionId).eq("roundNumber", session.currentRound),
    )
    .collect();
  const allRoundSeriesFinished = currentRoundSeries.every(
    (series) => series.status === "finished" || series.status === "forfeited",
  );

  if (allRoundSeriesFinished) {
    await startNextRoundInTransaction(ctx, sessionId);
  } else {
    await ctx.db.patch(sessionId, { currentPhase: "round_result" });
  }
}

async function startNextRoundInTransaction(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
) {
  const session = await mustGet(ctx, sessionId);
  const activePlayers = (await getSessionPlayers(ctx, sessionId)).filter(
    (player) => !player.isEliminated,
  );
  if (activePlayers.length === 1) {
    await finishGameInTransaction(ctx, sessionId, activePlayers[0]._id);
    return;
  }

  const nextRound = session.currentRound + 1;
  const round = generatePlayoffRound(activePlayers.map((player) => player._id));
  const matchIds: Id<"matches">[] = [];
  const seriesIds: Id<"series">[] = [];
  const now = Date.now();
  const roundBestOf = getBestOfForStage({
    activePlayers: activePlayers.length,
    roomBestOf: (session.bestOf ?? 3) as BestOf,
  });

  for (const byePlayerId of round.byes) {
    await ctx.db.patch(byePlayerId, {
      currentMatchId: undefined,
      currentSeriesId: undefined,
      roundNumber: nextRound,
      setupLocked: false,
    });
  }

  for (const pair of round.pairs) {
    const created = await createSeriesWithFirstMatch(ctx, {
      sessionId,
      roundNumber: nextRound,
      playerWhiteId: pair.playerWhiteId,
      playerBlackId: pair.playerBlackId,
      bestOf: roundBestOf,
      now,
    });
    matchIds.push(created.matchId);
    seriesIds.push(created.seriesId);
  }

  const bracket = await ctx.db
    .query("brackets")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .unique();
  if (bracket !== null) {
    await ctx.db.patch(bracket._id, {
      rounds: [
        ...bracket.rounds,
        {
          roundNumber: nextRound,
          matchIds,
          seriesIds,
          byePlayerIds: round.byes,
        },
      ],
      matches: [...bracket.matches, ...matchIds],
      seriesIds: [...(bracket.seriesIds ?? []), ...seriesIds],
    });
  }

  await ctx.db.patch(sessionId, {
    currentRound: nextRound,
    currentPhase: "preparation",
  });
}

async function createSeriesWithFirstMatch(
  ctx: MutationCtx,
  args: {
    sessionId: Id<"sessions">;
    roundNumber: number;
    playerWhiteId: Id<"players">;
    playerBlackId: Id<"players">;
    bestOf: BestOf;
    now: number;
  },
) {
  const seriesId = await ctx.db.insert("series", {
    sessionId: args.sessionId,
    roundNumber: args.roundNumber,
    playerWhiteId: args.playerWhiteId,
    playerBlackId: args.playerBlackId,
    status: "pending",
    bestOf: args.bestOf,
    whiteWins: 0,
    blackWins: 0,
    matchIds: [],
    createdAt: args.now,
  });

  const matchId = await ctx.db.insert("matches", {
    sessionId: args.sessionId,
    seriesId,
    roundNumber: args.roundNumber,
    gameNumber: 1,
    bestOf: args.bestOf,
    whiteSeriesWins: 0,
    blackSeriesWins: 0,
    playerWhiteId: args.playerWhiteId,
    playerBlackId: args.playerBlackId,
    status: "pending",
    ply: 0,
    moveHistory: [],
    createdAt: args.now,
  });

  await ctx.db.patch(seriesId, {
    currentMatchId: matchId,
    matchIds: [matchId],
  });

  const white = await mustGet(ctx, args.playerWhiteId);
  const black = await mustGet(ctx, args.playerBlackId);
  await ctx.db.patch(args.playerWhiteId, {
    currentMatchId: matchId,
    currentSeriesId: seriesId,
    roundNumber: args.roundNumber,
    setupLocked: Boolean(white.isBot),
  });
  await ctx.db.patch(args.playerBlackId, {
    currentMatchId: matchId,
    currentSeriesId: seriesId,
    roundNumber: args.roundNumber,
    setupLocked: Boolean(black.isBot),
  });

  await ensureBotSetup(ctx, { ...white, setupLocked: Boolean(white.isBot) });
  await ensureBotSetup(ctx, { ...black, setupLocked: Boolean(black.isBot) });
  await maybeScheduleMatchStart(ctx, matchId);

  return { seriesId, matchId };
}

async function finishSeriesGameInTransaction(
  ctx: MutationCtx,
  match: Doc<"matches">,
  resolved: {
    winnerId: Id<"players">;
    loserId: Id<"players">;
    reason: ResultReason;
  },
) {
  if (match.seriesId === undefined) {
    return;
  }

  const series = await mustGet(ctx, match.seriesId);
  if (series.status === "finished" || series.status === "forfeited") {
    return;
  }

  const now = Date.now();
  const winnerSide =
    resolved.winnerId === series.playerWhiteId ? "white" : "black";
  const whiteWins = series.whiteWins + (winnerSide === "white" ? 1 : 0);
  const blackWins = series.blackWins + (winnerSide === "black" ? 1 : 0);

  await ctx.db.patch(match._id, {
    status: resolved.reason === "forfeit" ? "forfeited" : "finished",
    winnerId: resolved.winnerId,
    loserId: resolved.loserId,
    resultReason: resolved.reason,
    whiteSeriesWins: whiteWins,
    blackSeriesWins: blackWins,
    finishedAt: now,
  });

  const seriesResolution = resolveSeries({
    bestOf: series.bestOf as BestOf,
    whiteWins,
    blackWins,
  });

  if (!seriesResolution.decided) {
    await ctx.db.patch(series._id, {
      status: "running",
      whiteWins,
      blackWins,
    });
    await clearPlayerPlacements(ctx, series.playerWhiteId);
    await clearPlayerPlacements(ctx, series.playerBlackId);
    await createNextSeriesGame(ctx, series, whiteWins, blackWins, now);
    await ctx.db.patch(match.sessionId, { currentPhase: "preparation" });
    return;
  }

  const seriesWinnerId =
    seriesResolution.winnerSide === "white"
      ? series.playerWhiteId
      : series.playerBlackId;
  const seriesLoserId =
    seriesResolution.loserSide === "white"
      ? series.playerWhiteId
      : series.playerBlackId;
  const winner = await mustGet(ctx, seriesWinnerId);
  const loser = await mustGet(ctx, seriesLoserId);
  const reward = rewardForWin(series.roundNumber);
  const activeBeforeFinish = (await getSessionPlayers(ctx, match.sessionId)).filter(
    (player) => !player.isEliminated,
  );
  const wonTournament = activeBeforeFinish.length === 2;

  await ctx.db.patch(series._id, {
    status: resolved.reason === "forfeit" ? "forfeited" : "finished",
    winnerId: winner._id,
    loserId: loser._id,
    whiteWins,
    blackWins,
    currentMatchId: undefined,
    finishedAt: now,
  });
  await ctx.db.patch(winner._id, {
    budget: winner.budget + reward,
    wins: winner.wins + 1,
    currentMatchId: undefined,
    currentSeriesId: undefined,
    setupLocked: false,
  });
  await ctx.db.patch(loser._id, {
    isEliminated: true,
    currentMatchId: undefined,
    currentSeriesId: undefined,
    setupLocked: false,
  });

  await recordProfileSeriesResult(ctx, {
    match,
    winner,
    loser,
    durationMs: Math.max(0, now - series.createdAt),
    wonTournament,
  });
  await clearPlayerPlacements(ctx, winner._id);
  await clearPlayerPlacements(ctx, loser._id);
  await maybeFinishOrAdvanceRound(ctx, match.sessionId);
}

async function createNextSeriesGame(
  ctx: MutationCtx,
  series: Doc<"series">,
  whiteWins: number,
  blackWins: number,
  now: number,
) {
  const gameNumber = series.matchIds.length + 1;
  const matchId = await ctx.db.insert("matches", {
    sessionId: series.sessionId,
    seriesId: series._id,
    roundNumber: series.roundNumber,
    gameNumber,
    bestOf: series.bestOf as BestOf,
    whiteSeriesWins: whiteWins,
    blackSeriesWins: blackWins,
    playerWhiteId: series.playerWhiteId,
    playerBlackId: series.playerBlackId,
    status: "pending",
    ply: 0,
    moveHistory: [],
    createdAt: now,
  });

  await ctx.db.patch(series._id, {
    currentMatchId: matchId,
    matchIds: [...series.matchIds, matchId],
  });

  const white = await mustGet(ctx, series.playerWhiteId);
  const black = await mustGet(ctx, series.playerBlackId);
  await ctx.db.patch(series.playerWhiteId, {
    currentMatchId: matchId,
    currentSeriesId: series._id,
    setupLocked: Boolean(white.isBot),
  });
  await ctx.db.patch(series.playerBlackId, {
    currentMatchId: matchId,
    currentSeriesId: series._id,
    setupLocked: Boolean(black.isBot),
  });

  await appendMatchToBracket(ctx, series.sessionId, series.roundNumber, matchId);
  await ensureBotSetup(ctx, { ...white, setupLocked: Boolean(white.isBot) });
  await ensureBotSetup(ctx, { ...black, setupLocked: Boolean(black.isBot) });
  await maybeScheduleMatchStart(ctx, matchId);
}

async function appendMatchToBracket(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  roundNumber: number,
  matchId: Id<"matches">,
) {
  const bracket = await ctx.db
    .query("brackets")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .unique();
  if (bracket === null) {
    return;
  }

  await ctx.db.patch(bracket._id, {
    matches: [...bracket.matches, matchId],
    rounds: bracket.rounds.map((round) =>
      round.roundNumber === roundNumber
        ? { ...round, matchIds: [...round.matchIds, matchId] }
        : round,
    ),
  });
}

async function maybeScheduleMatchStart(
  ctx: MutationCtx,
  matchId: Id<"matches">,
) {
  const match = await mustGet(ctx, matchId);
  const [white, black] = await Promise.all([
    ctx.db.get(match.playerWhiteId),
    ctx.db.get(match.playerBlackId),
  ]);
  if (white?.setupLocked && black?.setupLocked) {
    await ctx.scheduler.runAfter(0, internal.royale.startMatch, { matchId });
  }
}

async function ensureBotSetup(ctx: MutationCtx, player: Doc<"players">) {
  if (!player.isBot) {
    return;
  }

  const pieces = await getPlayerPieces(ctx, player._id);
  const usedSquares = new Set<LocalSquare>();
  const typeCounts = new Map<PieceType, number>();

  for (const piece of pieces) {
    const type = piece.type as PieceType;
    const typeIndex = typeCounts.get(type) ?? 0;
    const square = getBotSquare(type, typeIndex, usedSquares);
    typeCounts.set(type, typeIndex + 1);
    if (square === null) {
      continue;
    }
    usedSquares.add(square);
    await ctx.db.patch(piece._id, {
      localSquare: square,
      isPlaced: true,
    });
  }

  await ctx.db.patch(player._id, { setupLocked: true });
}

async function createBotPiece(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  ownerId: Id<"players">,
  type: PieceType,
  createdAt: number,
  placementByType: Map<PieceType, LocalSquare[]>,
) {
  const placements = placementByType.get(type) ?? [];
  const localSquare = placements.shift();
  await ctx.db.insert("pieces", {
    sessionId,
    ownerId,
    type,
    cost: PIECE_PRICES[type],
    localSquare,
    isPlaced: localSquare !== undefined,
    createdAt,
  });
}

async function recordProfileSeriesResult(
  ctx: MutationCtx,
  args: {
    match: Doc<"matches">;
    winner: Doc<"players">;
    loser: Doc<"players">;
    durationMs: number;
    wonTournament: boolean;
  },
) {
  const winnerProfile =
    args.winner.userId === undefined
      ? null
      : await ensureProfile(ctx, {
          userId: args.winner.userId,
          username: args.winner.username,
        });
  const loserProfile =
    args.loser.userId === undefined
      ? null
      : await ensureProfile(ctx, {
          userId: args.loser.userId,
          username: args.loser.username,
        });
  const elo =
    winnerProfile !== null && loserProfile !== null
      ? applyEloResult(
          args.winner._id === args.match.playerWhiteId
            ? winnerProfile.rating
            : loserProfile.rating,
          args.winner._id === args.match.playerWhiteId
            ? loserProfile.rating
            : winnerProfile.rating,
          args.winner._id === args.match.playerWhiteId ? "white" : "black",
        )
      : null;

  if (winnerProfile !== null) {
    const ratingAfter =
      elo === null
        ? winnerProfile.rating
        : args.winner._id === args.match.playerWhiteId
          ? elo.whiteRating
          : elo.blackRating;
    const xpAwarded = calculateMatchXp({
      durationMs: args.durationMs,
      wonSeries: true,
      wonTournament: args.wonTournament,
    });
    await ctx.db.patch(winnerProfile._id, {
      rating: ratingAfter,
      xp: winnerProfile.xp + xpAwarded,
      hoursPlayedMs: winnerProfile.hoursPlayedMs + args.durationMs,
      matchesPlayed: winnerProfile.matchesPlayed + 1,
      seriesWins: winnerProfile.seriesWins + 1,
      updatedAt: Date.now(),
    });
    await ctx.db.insert("matchHistory", {
      userId: winnerProfile.userId,
      sessionId: args.match.sessionId,
      matchId: args.match._id,
      opponentName: args.loser.username,
      result: "win",
      ratingBefore: winnerProfile.rating,
      ratingAfter,
      xpAwarded,
      durationMs: args.durationMs,
      createdAt: Date.now(),
    });
  }

  if (loserProfile !== null) {
    const ratingAfter =
      elo === null
        ? loserProfile.rating
        : args.loser._id === args.match.playerWhiteId
          ? elo.whiteRating
          : elo.blackRating;
    const xpAwarded = calculateMatchXp({
      durationMs: args.durationMs,
      wonSeries: false,
      wonTournament: false,
    });
    await ctx.db.patch(loserProfile._id, {
      rating: ratingAfter,
      xp: loserProfile.xp + xpAwarded,
      hoursPlayedMs: loserProfile.hoursPlayedMs + args.durationMs,
      matchesPlayed: loserProfile.matchesPlayed + 1,
      updatedAt: Date.now(),
    });
    await ctx.db.insert("matchHistory", {
      userId: loserProfile.userId,
      sessionId: args.match.sessionId,
      matchId: args.match._id,
      opponentName: args.winner.username,
      result: "loss",
      ratingBefore: loserProfile.rating,
      ratingAfter,
      xpAwarded,
      durationMs: args.durationMs,
      createdAt: Date.now(),
    });
  }
}

async function ensureProfile(
  ctx: MutationCtx,
  user: { userId: string; username: string },
) {
  const existing = await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", user.userId))
    .unique();
  if (existing !== null) {
    return existing;
  }

  const now = Date.now();
  const profileId = await ctx.db.insert("profiles", {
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

  return await mustGet(ctx, profileId);
}

function getBotSquare(
  type: PieceType,
  typeIndex: number,
  usedSquares: Set<LocalSquare>,
): LocalSquare | null {
  const squaresByType: Record<PieceType, LocalSquare[]> = {
    king: ["e1"],
    queen: ["d1", "e2"],
    rook: ["a1", "h1"],
    bishop: ["c1", "f1"],
    knight: ["b1", "g1"],
    pawn: ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"],
  };
  const preferred = squaresByType[type][typeIndex];
  if (preferred !== undefined && !usedSquares.has(preferred)) {
    return preferred;
  }
  return squaresByType[type].find((square) => !usedSquares.has(square)) ?? null;
}

async function finishGameInTransaction(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  championId: Id<"players">,
) {
  await ctx.db.patch(sessionId, {
    status: "finished",
    currentPhase: "finished",
    championId,
  });

  const bracket = await ctx.db
    .query("brackets")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .unique();
  if (bracket !== null) {
    await ctx.db.patch(bracket._id, { championId });
  }

  await awardTournamentStats(ctx, sessionId, championId);
}

async function awardTournamentStats(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  championId: Id<"players">,
) {
  const players = await getSessionPlayers(ctx, sessionId);
  for (const player of players) {
    if (player.userId === undefined) {
      continue;
    }
    const profile = await ensureProfile(ctx, {
      userId: player.userId,
      username: player.username,
    });
    await ctx.db.patch(profile._id, {
      tournamentsPlayed: profile.tournamentsPlayed + 1,
      tournamentsWon:
        player._id === championId
          ? profile.tournamentsWon + 1
          : profile.tournamentsWon,
      updatedAt: Date.now(),
    });
  }
}

function resolveDrawByMaterial(match: Doc<"matches">): {
  winnerId: Id<"players">;
  loserId: Id<"players">;
  reason: "material_tiebreak" | "coin_flip";
} {
  const whiteMaterial =
    match.fen === undefined ? 0 : materialValueFromFen(match.fen, "white");
  const blackMaterial =
    match.fen === undefined ? 0 : materialValueFromFen(match.fen, "black");

  if (whiteMaterial > blackMaterial) {
    return {
      winnerId: match.playerWhiteId,
      loserId: match.playerBlackId,
      reason: "material_tiebreak",
    };
  }
  if (blackMaterial > whiteMaterial) {
    return {
      winnerId: match.playerBlackId,
      loserId: match.playerWhiteId,
      reason: "material_tiebreak",
    };
  }

  const whiteWinsFlip = Math.random() >= 0.5;
  return {
    winnerId: whiteWinsFlip ? match.playerWhiteId : match.playerBlackId,
    loserId: whiteWinsFlip ? match.playerBlackId : match.playerWhiteId,
    reason: "coin_flip",
  };
}

function getPositionKey(fen: string): string {
  return fen.split(" ").slice(0, 4).join(" ");
}

function getTerminalResult(
  chess: Chess,
  ply: number,
  match: Doc<"matches">,
):
  | { winnerId: Id<"players">; loserId: Id<"players">; reason: ResultReason }
  | { reason: "stalemate" | "threefold_repetition" | "fifty_move_rule" | "insufficient_material" | "max_plies" | "draw" }
  | null {
  if (chess.isCheckmate()) {
    const loserId = chess.turn() === "w" ? match.playerWhiteId : match.playerBlackId;
    const winnerId = chess.turn() === "w" ? match.playerBlackId : match.playerWhiteId;
    return { winnerId, loserId, reason: "checkmate" };
  }
  if (chess.isStalemate()) {
    return { reason: "stalemate" };
  }
  if (chess.isDrawByFiftyMoves()) {
    return { reason: "fifty_move_rule" };
  }
  if (chess.isInsufficientMaterial()) {
    return { reason: "insufficient_material" };
  }
  if (match.positionHistory !== undefined) {
    const currentKey = getPositionKey(chess.fen());
    let count = 0;
    for (const key of match.positionHistory) {
      if (key === currentKey) count++;
    }
    if (count >= 3) {
      return { reason: "threefold_repetition" };
    }
  }
  if (ply >= MAX_PLIES) {
    return { reason: "max_plies" };
  }
  return null;
}

async function clearPlayerPlacements(ctx: MutationCtx, playerId: Id<"players">) {
  const pieces = await getPlayerPieces(ctx, playerId);
  const cleared = clearRosterPlacements(pieces.map(toRosterPiece));
  for (const piece of pieces) {
    const clearedPiece = cleared.find((candidate) => candidate.id === piece._id);
    if (clearedPiece !== undefined) {
      await ctx.db.patch(piece._id, {
        localSquare: undefined,
        isPlaced: clearedPiece.isPlaced,
      });
    }
  }
}

async function assertActivePlayerMutation(
  ctx: MutationCtx,
  args: {
    sessionId: Id<"sessions">;
    playerId: Id<"players">;
    guestToken?: string;
  },
) {
  const session = await mustGet(ctx, args.sessionId);
  const player = await mustGet(ctx, args.playerId);
  if (player.sessionId !== session._id) {
    throw new Error("Player is not in this session.");
  }
  if (player.isEliminated) {
    throw new Error("Eliminated players cannot act.");
  }

  await assertPlayerAccess(ctx, session._id, player, args.guestToken);
  return { session, player };
}

async function assertPlayerAccess(
  ctx: MutationCtx | QueryCtx,
  sessionId: Id<"sessions">,
  player: Doc<"players">,
  guestToken?: string,
) {
  if (player.isHost) {
    await assertHostIdentity(ctx, sessionId);
    return;
  }

  if (guestToken === undefined) {
    throw new Error("Guest token is required.");
  }
  await assertGuestToken(player, guestToken);
}

async function assertHostIdentity(
  ctx: MutationCtx | QueryCtx,
  sessionId: Id<"sessions">,
) {
  const session = await mustGet(ctx, sessionId);
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null || identity.tokenIdentifier !== session.hostId) {
    throw new Error("Host permission is required.");
  }
  return session;
}

async function assertGuestToken(
  player: Doc<"players">,
  guestToken: string,
) {
  if (player.guestTokenHash === undefined) {
    throw new Error("Player does not use a guest token.");
  }

  const hash = await hashGuestToken(player.sessionId, guestToken);
  if (hash !== player.guestTokenHash) {
    throw new Error("Invalid guest token.");
  }
}

function assertSessionConfig(
  maxPlayers: number,
  startingBudget: number,
  inviteCode: string,
  bestOf: number = 3,
) {
  if (!isSupportedPlayerCount(maxPlayers)) {
    throw new Error("Player count must be an even number from 2 to 16.");
  }
  if (startingBudget < 0 || !Number.isInteger(startingBudget)) {
    throw new Error("Starting budget must be a non-negative integer.");
  }
  if (!isSupportedBestOf(bestOf)) {
    throw new Error("Series length must be best-of 1, 3, or 5.");
  }
  if (inviteCode.trim().length < 4) {
    throw new Error("Invite code must be at least 4 characters.");
  }
}

async function getSessionByInviteCode(
  ctx: MutationCtx | QueryCtx,
  inviteCode: string,
) {
  return await ctx.db
    .query("sessions")
    .withIndex("by_code", (q) => q.eq("code", inviteCode.trim()))
    .unique();
}

async function getSessionPlayers(
  ctx: MutationCtx | QueryCtx,
  sessionId: Id<"sessions">,
) {
  return await ctx.db
    .query("players")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .collect();
}

async function getPlayerPieces(ctx: MutationCtx | QueryCtx, ownerId: Id<"players">) {
  return await ctx.db
    .query("pieces")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .collect();
}

async function createKing(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  ownerId: Id<"players">,
  createdAt: number,
) {
  await ctx.db.insert("pieces", {
    sessionId,
    ownerId,
    type: "king",
    cost: 0,
    isPlaced: false,
    createdAt,
  });
}

function publicPlayer(
  player: Doc<"players">,
  selectedFrame?: SelectedProfileFrame,
) {
  return {
    id: player._id,
    currentMatchId: player.currentMatchId,
    currentSeriesId: player.currentSeriesId,
    username: player.username,
    isHost: player.isHost,
    isBot: Boolean(player.isBot),
    isConnected: player.isConnected,
    isEliminated: player.isEliminated,
    wins: player.wins,
    roundNumber: player.roundNumber,
    setupLocked: player.setupLocked,
    selectedFrame,
  };
}

async function getSelectedFrameMap(
  ctx: QueryCtx,
  players: Doc<"players">[],
): Promise<Map<Id<"players">, SelectedProfileFrame>> {
  const userIds = Array.from(
    new Set(
      players
        .map((player) => player.userId)
        .filter((userId): userId is string => userId !== undefined),
    ),
  );
  if (userIds.length === 0) {
    return new Map();
  }

  const profiles = (
    await Promise.all(
      userIds.map((userId) =>
        ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", userId))
          .unique(),
      ),
    )
  ).filter((profile): profile is Doc<"profiles"> => profile !== null);
  const selectedFrameIds = Array.from(
    new Set(
      profiles
        .map((profile) => profile.selectedFrameId)
        .filter((frameId): frameId is Id<"profileFrames"> => frameId !== undefined),
    ),
  );
  const frames = (
    await Promise.all(selectedFrameIds.map((frameId) => ctx.db.get(frameId)))
  ).filter((frame): frame is Doc<"profileFrames"> => frame !== null);

  return new Map(
    players
      .map((player) => {
        const selectedFrame = resolveSelectedFrameForUser({
          userId: player.userId,
          profiles,
          frames: frames.map((frame) => ({
            id: frame._id,
            frameName: frame.frameName,
            imageUrl: frame.imageUrl,
          })),
        });
        return selectedFrame === undefined
          ? null
          : ([player._id, selectedFrame] as const);
      })
      .filter(
        (entry): entry is readonly [Id<"players">, SelectedProfileFrame] =>
          entry !== null,
      ),
  );
}

function toRosterPiece(piece: Doc<"pieces">): RosterPiece {
  return {
    id: piece._id,
    type: piece.type as PieceType,
    localSquare: (piece.localSquare ?? null) as RosterPiece["localSquare"],
    isPlaced: piece.isPlaced,
  };
}

async function mustGet<TableName extends keyof DocByTableName>(
  ctx: MutationCtx | QueryCtx,
  id: Id<TableName>,
): Promise<Doc<TableName>> {
  const document = await ctx.db.get(id);
  if (document === null) {
    throw new Error("Document not found.");
  }
  return document;
}

type DocByTableName = {
  sessions: Doc<"sessions">;
  players: Doc<"players">;
  pieces: Doc<"pieces">;
  matches: Doc<"matches">;
  series: Doc<"series">;
  brackets: Doc<"brackets">;
  sessionEvents: Doc<"sessionEvents">;
  profiles: Doc<"profiles">;
  matchHistory: Doc<"matchHistory">;
  subscriptions: Doc<"subscriptions">;
  figureSkins: Doc<"figureSkins">;
  profileFrames: Doc<"profileFrames">;
  profileFramePurchases: Doc<"profileFramePurchases">;
};
type ResultReason =
  | "checkmate"
  | "timeout"
  | "resignation"
  | "forfeit"
  | "stalemate"
  | "threefold_repetition"
  | "fifty_move_rule"
  | "insufficient_material"
  | "max_plies"
  | "draw"
  | "material_tiebreak"
  | "coin_flip";

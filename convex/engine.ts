"use node";

import { Chess } from "chess.js";
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import initStockfish from "stockfish";
import { chooseDifficultyMove } from "./lib/engineMoves";
import { chooseMinimaxMove } from "./lib/chessAI";

const ENGINE_MOVETIME_MS = 140;
const ENGINE_FALLBACK_TIMEOUT_MS = 450;
const ENGINE_INIT_TIMEOUT_MS = 3000;

let enginePromise: Promise<StockfishEngine> | null = null;
let engineQueue: Promise<unknown> = Promise.resolve();
let stockfishAvailable = true;

export const playNextMove = internalAction({
  args: {
    matchId: v.id("matches"),
    expectedPly: v.number(),
  },
  handler: async (ctx, args) => {
    const input = await ctx.runQuery(internal.royale.getEngineInput, args);
    if (input === null) {
      return { applied: false, reason: "stale" };
    }

    const move = await chooseBestMove(
      input.fen,
      input.moveHistory,
      input.activeDifficulty,
    );
    if (move === null) {
      await ctx.runMutation(internal.royale.finishTerminalPosition, {
        matchId: input.matchId,
        expectedPly: input.expectedPly,
      });
      return { applied: false, reason: "no_legal_moves" };
    }

    await ctx.runMutation(internal.royale.applyEngineMove, {
      matchId: input.matchId,
      expectedPly: input.expectedPly,
      move,
    });

    return { applied: true, move };
  },
});

async function chooseBestMove(
  fen: string,
  moveHistory: string[],
  activeDifficulty?: string | null,
): Promise<string | null> {
  const chess = new Chess(fen);
  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length === 0) {
    return null;
  }

  let stockfishMove: string | null = null;
  if (stockfishAvailable) {
    try {
      stockfishMove = await withEngineLock(() => getStockfishBestMove(fen));
    } catch {
      stockfishAvailable = false;
    }
  }

  const preferredMove =
    activeDifficulty === "easy"
      ? null
      : stockfishMove ?? chooseMinimaxMove(fen, 2);
  return chooseDifficultyMove(fen, moveHistory, preferredMove, activeDifficulty);
}

async function getStockfishBestMove(fen: string): Promise<string | null> {
  const engine = await getEngine();
  if (engine === null) {
    throw new Error("Stockfish failed to initialize.");
  }
  const lines: string[] = [];
  const originalConsoleLog = console.log;
  let listenerSet = false;

  return await new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Stockfish timed out."));
    }, ENGINE_FALLBACK_TIMEOUT_MS);

    function cleanup() {
      clearTimeout(timeout);
      console.log = originalConsoleLog;
      if (listenerSet && engine.listener !== undefined) {
        engine.listener = null;
        listenerSet = false;
      }
    }

    function onLine(line: string) {
      lines.push(line);
      const bestMove = parseBestMove(line);
      if (bestMove !== null) {
        cleanup();
        resolve(bestMove);
      }
    }

    // Try engine.listener first (direct WASM hook)
    if (engine.listener !== undefined) {
      engine.listener = onLine;
      listenerSet = true;
    }

    // Fallback: intercept console.log
    console.log = (...args: unknown[]) => {
      onLine(args.join(" "));
    };

    engine.sendCommand("uci");
    engine.sendCommand("isready");
    engine.sendCommand(`position fen ${fen}`);
    engine.sendCommand(`go movetime ${ENGINE_MOVETIME_MS}`);
  }).finally(() => {
    console.log = originalConsoleLog;
    if (listenerSet && engine.listener !== undefined) {
      engine.listener = null;
    }
    if (lines.length === 0) {
      throw new Error("Stockfish produced no output.");
    }
  });
}

async function getEngine() {
  if (enginePromise === null) {
    enginePromise = Promise.race([
      initStockfish("lite-single"),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Stockfish initialization timed out.")),
          ENGINE_INIT_TIMEOUT_MS,
        ),
      ),
    ]);
  }
  return await enginePromise;
}

async function withEngineLock<T>(operation: () => Promise<T>): Promise<T> {
  const previous = engineQueue;
  let release!: () => void;
  engineQueue = new Promise<void>((resolve) => {
    release = () => resolve();
  });

  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
}

function parseBestMove(line: string): string | null {
  const match = /^bestmove\s+(\S+)/.exec(line.trim());
  if (match === null || match[1] === "(none)") {
    return null;
  }
  return match[1];
}

type StockfishEngine = {
  sendCommand(command: string): void;
  listener?: ((line: string) => void) | null;
};

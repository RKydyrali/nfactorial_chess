import { validateFen } from "chess.js";

export type PieceType =
  | "pawn"
  | "knight"
  | "bishop"
  | "rook"
  | "queen"
  | "king";

export type LocalSquare = `${"a" | "b" | "c" | "d" | "e" | "f" | "g" | "h"}${
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"}`;

export type RosterPiece = {
  id: string;
  type: PieceType;
  localSquare: LocalSquare | null;
  isPlaced: boolean;
};

export type SetupValidation = {
  ok: boolean;
  errors: string[];
};

export type RunningMatchState = {
  status: "running" | "finished" | "pending" | "forfeited";
  ply: number;
  fen: string;
  moveHistory: string[];
  positionHistory?: string[];
};

export const PIECE_PRICES: Record<PieceType, number> = {
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0,
};

const PIECE_TO_FEN: Record<PieceType, string> = {
  pawn: "p",
  knight: "n",
  bishop: "b",
  rook: "r",
  queen: "q",
  king: "k",
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export function isPowerOfTwoPlayerCount(count: number): boolean {
  return Number.isInteger(count) && count >= 2 && (count & (count - 1)) === 0;
}

export async function hashGuestToken(
  sessionId: string,
  guestToken: string,
): Promise<string> {
  const bytes = new TextEncoder().encode(`${sessionId}:${guestToken}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function mirrorSquare180(square: LocalSquare): LocalSquare {
  const file = square[0];
  const rank = Number(square[1]);
  const fileIndex = FILES.indexOf(file as (typeof FILES)[number]);

  if (fileIndex === -1 || rank < 1 || rank > 8) {
    throw new Error(`Invalid square: ${square}`);
  }

  const mirroredFile = FILES[7 - fileIndex];
  const mirroredRank = 9 - rank;
  return `${mirroredFile}${mirroredRank}` as LocalSquare;
}

export function validateSetup(pieces: RosterPiece[]): SetupValidation {
  const errors: string[] = [];
  const placedSquares = new Map<string, string>();
  const kings = pieces.filter((piece) => piece.type === "king");

  if (kings.length !== 1) {
    errors.push("Setup must contain exactly one King.");
  }

  for (const piece of pieces) {
    if (!piece.isPlaced) {
      continue;
    }

    if (piece.localSquare === null) {
      errors.push(`Placed piece ${piece.id} must have a square.`);
      continue;
    }

    const square = piece.localSquare;
    const rank = Number(square[1]);

    if (!/^[a-h][1-8]$/.test(square)) {
      errors.push(`Invalid square ${square}.`);
      continue;
    }

    const previousPieceId = placedSquares.get(square);
    if (previousPieceId !== undefined) {
      errors.push(`Square ${square} is occupied by multiple pieces.`);
    } else {
      placedSquares.set(square, piece.id);
    }

    if (piece.type === "king" && rank !== 1) {
      errors.push("King must be placed on local rank 1.");
    } else if (piece.type === "pawn" && rank !== 2) {
      errors.push("Pawns must be placed on local rank 2.");
    } else if (piece.type !== "king" && piece.type !== "pawn" && rank > 2) {
      errors.push("Non-pawn pieces must be placed on local ranks 1-2.");
    }
  }

  if (kings.length === 1) {
    const king = kings[0];
    if (!king.isPlaced || king.localSquare === null) {
      errors.push("King must be placed on local rank 1.");
    }
  }

  return { ok: errors.length === 0, errors };
}

export function buildMatchFen(
  whitePieces: RosterPiece[],
  blackPieces: RosterPiece[],
): string {
  const whiteValidation = validateSetup(whitePieces);
  const blackValidation = validateSetup(blackPieces);

  if (!whiteValidation.ok || !blackValidation.ok) {
    throw new Error(
      [...whiteValidation.errors, ...blackValidation.errors].join(" "),
    );
  }

  const board = new Map<LocalSquare, string>();
  placeFenPieces(board, whitePieces, "white");
  placeFenPieces(board, blackPieces, "black");

  const placement = Array.from({ length: 8 }, (_, rankIndex) => {
    const rank = 8 - rankIndex;
    let empty = 0;
    let row = "";

    for (const file of FILES) {
      const square = `${file}${rank}` as LocalSquare;
      const piece = board.get(square);
      if (piece === undefined) {
        empty += 1;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += piece;
      }
    }

    return row + (empty > 0 ? String(empty) : "");
  }).join("/");

  const fen = `${placement} w - - 0 1`;
  const validation = validateFen(fen);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  return fen;
}

export function applyEngineMoveState(
  match: RunningMatchState,
  args: { expectedPly: number; move: string; nextFen: string; positionKey?: string },
): { changed: boolean; match: RunningMatchState } {
  if (match.status !== "running" || match.ply !== args.expectedPly) {
    return { changed: false, match };
  }

  const positionHistory =
    args.positionKey !== undefined
      ? [...(match.positionHistory ?? []), args.positionKey]
      : match.positionHistory;

  return {
    changed: true,
    match: {
      ...match,
      ply: match.ply + 1,
      fen: args.nextFen,
      moveHistory: [...match.moveHistory, args.move],
      positionHistory,
    },
  };
}

export function hasRepeatedBacktrackingCycle(
  moveHistory: string[],
  cyclePlies = 4,
): boolean {
  if (moveHistory.length < cyclePlies + 2) {
    return false;
  }

  const recentMoves = moveHistory.slice(-cyclePlies);
  return recentMoves.every((move, index) => {
    const previousSameSideMove =
      moveHistory[moveHistory.length - cyclePlies + index - 2];
    return isBacktrackingMove(move, previousSameSideMove);
  });
}

export function clearRosterPlacements(pieces: RosterPiece[]): RosterPiece[] {
  return pieces.map((piece) => ({
    ...piece,
    localSquare: null,
    isPlaced: false,
  }));
}

export function generateFirstRoundPairs<T>(
  playerIds: T[],
  shuffle: (playerIds: T[]) => T[] = shuffleCopy,
): Array<{ roundNumber: 1; playerWhiteId: T; playerBlackId: T }> {
  if (!isPowerOfTwoPlayerCount(playerIds.length)) {
    throw new Error("Player count must be a power of two.");
  }

  const seeded = shuffle([...playerIds]);
  const pairs: Array<{
    roundNumber: 1;
    playerWhiteId: T;
    playerBlackId: T;
  }> = [];

  for (let index = 0; index < seeded.length; index += 2) {
    pairs.push({
      roundNumber: 1,
      playerWhiteId: seeded[index],
      playerBlackId: seeded[index + 1],
    });
  }

  return pairs;
}

export function rewardForWin(roundNumber: number): number {
  return 5 + roundNumber;
}

export function materialValueFromFen(
  fen: string,
  color: "white" | "black",
): number {
  const placement = fen.split(" ")[0];
  let total = 0;

  for (const char of placement) {
    if (!/[pnbrqkPNBRQK]/.test(char)) {
      continue;
    }

    const isWhitePiece = char === char.toUpperCase();
    if ((color === "white") !== isWhitePiece) {
      continue;
    }

    const type = fenPieceToType(char.toLowerCase());
    total += type === "king" ? 0 : PIECE_PRICES[type];
  }

  return total;
}

function placeFenPieces(
  board: Map<LocalSquare, string>,
  pieces: RosterPiece[],
  color: "white" | "black",
) {
  for (const piece of pieces) {
    if (!piece.isPlaced || piece.localSquare === null) {
      continue;
    }

    const square =
      color === "white" ? piece.localSquare : mirrorSquare180(piece.localSquare);
    if (board.has(square)) {
      throw new Error(`Square ${square} is occupied by both armies.`);
    }

    const fenPiece = PIECE_TO_FEN[piece.type];
    board.set(square, color === "white" ? fenPiece.toUpperCase() : fenPiece);
  }
}

function shuffleCopy<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function isBacktrackingMove(move: string, previousSameSideMove?: string) {
  if (previousSameSideMove === undefined) {
    return false;
  }

  const from = move.slice(0, 2);
  const to = move.slice(2, 4);
  const previousFrom = previousSameSideMove.slice(0, 2);
  const previousTo = previousSameSideMove.slice(2, 4);
  return from === previousTo && to === previousFrom;
}

function fenPieceToType(piece: string): PieceType {
  switch (piece) {
    case "p":
      return "pawn";
    case "n":
      return "knight";
    case "b":
      return "bishop";
    case "r":
      return "rook";
    case "q":
      return "queen";
    case "k":
      return "king";
    default:
      throw new Error(`Unknown FEN piece: ${piece}`);
  }
}

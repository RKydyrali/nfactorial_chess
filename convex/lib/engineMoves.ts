import { Chess, type Color, type Square } from "chess.js";
import { PIECE_PRICES, type PieceType } from "./royale";

type VerboseMove = {
  after: string;
  before: string;
  captured?: string;
  color: "b" | "w";
  flags: string;
  from: string;
  lan: string;
  piece: string;
  promotion?: string;
  san: string;
  to: string;
};

const CHECKMATE_SCORE = 100_000;
const STOCKFISH_PREFERENCE_SCORE = 420;
const IMMEDIATE_BACKTRACK_PENALTY = 900;
const KING_PRESSURE_MULTIPLIER = 38;
const CENTER_CONTROL_SCORE = 18;

type BotDifficulty = "easy" | "balanced" | "expert";

export function chooseAggressiveMove(
  fen: string,
  moveHistory: string[],
  preferredMove?: string | null,
): string | null {
  return rankMoves(fen, moveHistory, preferredMove)[0]?.move.lan ?? null;
}

export function chooseDifficultyMove(
  fen: string,
  moveHistory: string[],
  preferredMove?: string | null,
  difficulty?: string | null,
): string | null {
  const rankedMoves = rankMoves(fen, moveHistory, preferredMove);
  if (rankedMoves.length === 0) {
    return null;
  }

  const normalizedDifficulty = normalizeDifficulty(difficulty);
  if (normalizedDifficulty === "expert") {
    return rankedMoves[0].move.lan;
  }

  if (normalizedDifficulty === "easy") {
    const preferred = rankedMoves.find(
      ({ move, isImmediateBacktrack }) =>
        move.lan === preferredMove && !isImmediateBacktrack,
    );
    if (preferred !== undefined) {
      return preferred.move.lan;
    }

    const quietMistake = rankedMoves.find(
      ({ isCheck, isCapture, isImmediateBacktrack, isMate }) =>
        !isMate && !isCheck && !isCapture && !isImmediateBacktrack,
    );
    return quietMistake?.move.lan ?? rankedMoves[Math.min(1, rankedMoves.length - 1)].move.lan;
  }

  const topMove = rankedMoves[0];
  const secondMove = rankedMoves[1];
  if (
    secondMove !== undefined &&
    !topMove.isMate &&
    topMove.score - secondMove.score <= 80
  ) {
    return secondMove.move.lan;
  }
  return topMove.move.lan;
}

function rankMoves(
  fen: string,
  moveHistory: string[],
  preferredMove?: string | null,
) {
  const chess = new Chess(fen);
  const legalMoves = chess.moves({ verbose: true }) as VerboseMove[];
  return legalMoves
    .map((move, index) => {
      const after = new Chess(fen);
      after.move(move.lan);
      return {
        move,
        index,
        isCapture: move.captured !== undefined,
        isCheck: after.inCheck(),
        isImmediateBacktrack: isImmediateBacktrack(move, moveHistory),
        isMate: after.isCheckmate(),
        score: scoreMove(fen, move, moveHistory, preferredMove),
      };
    })
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return left.index - right.index;
    });
}

function scoreMove(
  fen: string,
  move: VerboseMove,
  moveHistory: string[],
  preferredMove?: string | null,
) {
  const side = move.color === "w" ? "white" : "black";
  const beforeMaterial = materialBalance(fen, side);
  const after = new Chess(fen);
  after.move(move.lan);

  if (after.isCheckmate()) {
    return CHECKMATE_SCORE;
  }

  const afterFen = after.fen();
  const afterMaterial = materialBalance(afterFen, side);
  let score = (afterMaterial - beforeMaterial) * 120;

  if (preferredMove !== undefined && preferredMove !== null && move.lan === preferredMove) {
    score += STOCKFISH_PREFERENCE_SCORE;
  }

  if (move.captured !== undefined) {
    score += 360 + pieceValue(move.captured) * 120 - pieceValue(move.piece) * 6;
  }

  if (move.promotion !== undefined) {
    score += 500 + pieceValue(move.promotion) * 90;
  }

  if (after.inCheck()) {
    score += 240;
  }

  if (isImmediateBacktrack(move, moveHistory)) {
    score -= IMMEDIATE_BACKTRACK_PENALTY;
  }

  score += kingPressureScore(after, move.color === "w" ? "b" : "w") * KING_PRESSURE_MULTIPLIER;
  score += controlledCenterScore(after, move.color) * CENTER_CONTROL_SCORE;

  if (isQuietMove(move)) {
    score += progressScore(move);
  }

  return score;
}

function kingPressureScore(chess: Chess, defendingColor: Color) {
  const kingSquare = findKingSquare(chess, defendingColor);
  if (kingSquare === null) {
    return 0;
  }

  const attackingColor: Color = defendingColor === "w" ? "b" : "w";
  return surroundingSquares(kingSquare).filter((square) => {
    const occupant = chess.get(square);
    if (occupant?.color === defendingColor) {
      return false;
    }
    return chess.isAttacked(square, attackingColor);
  }).length;
}

function controlledCenterScore(chess: Chess, attackingColor: Color) {
  const centerSquares: Square[] = ["d4", "e4", "d5", "e5"];
  return centerSquares.filter((square) => chess.isAttacked(square, attackingColor)).length;
}

function findKingSquare(chess: Chess, color: Color): Square | null {
  const board = chess.board();
  for (let rank = 0; rank < board.length; rank++) {
    for (let file = 0; file < board[rank].length; file++) {
      const piece = board[rank][file];
      if (piece?.type === "k" && piece.color === color) {
        const fileName = "abcdefgh"[file];
        const rankName = String(8 - rank);
        return `${fileName}${rankName}` as Square;
      }
    }
  }
  return null;
}

function surroundingSquares(square: Square): Square[] {
  const fileIndex = "abcdefgh".indexOf(square[0]);
  const rank = Number(square[1]);
  const squares: Square[] = [];

  for (let fileDelta = -1; fileDelta <= 1; fileDelta++) {
    for (let rankDelta = -1; rankDelta <= 1; rankDelta++) {
      if (fileDelta === 0 && rankDelta === 0) {
        continue;
      }
      const nextFile = fileIndex + fileDelta;
      const nextRank = rank + rankDelta;
      if (nextFile >= 0 && nextFile < 8 && nextRank >= 1 && nextRank <= 8) {
        squares.push(`${"abcdefgh"[nextFile]}${nextRank}` as Square);
      }
    }
  }

  return squares;
}

function normalizeDifficulty(difficulty?: string | null): BotDifficulty {
  if (difficulty === "easy") return "easy";
  if (difficulty === "expert" || difficulty === "hard") return "expert";
  return "balanced";
}

function isImmediateBacktrack(move: VerboseMove, moveHistory: string[]) {
  const previousSameSideMove = moveHistory.at(-2);
  if (previousSameSideMove === undefined) {
    return false;
  }

  const previousFrom = previousSameSideMove.slice(0, 2);
  const previousTo = previousSameSideMove.slice(2, 4);
  return move.from === previousTo && move.to === previousFrom;
}

function isQuietMove(move: VerboseMove) {
  return move.captured === undefined && move.promotion === undefined && !move.san.includes("+");
}

function progressScore(move: VerboseMove) {
  if (move.piece === "p") {
    const fromRank = Number(move.from[1]);
    const toRank = Number(move.to[1]);
    return move.color === "w" ? (toRank - fromRank) * 18 : (fromRank - toRank) * 18;
  }

  const centerFiles = new Set(["c", "d", "e", "f"]);
  const centerRanks = new Set(["3", "4", "5", "6"]);
  const leavesHomeRank =
    (move.color === "w" && move.from[1] === "1") ||
    (move.color === "b" && move.from[1] === "8");
  const entersCenter = centerFiles.has(move.to[0]) && centerRanks.has(move.to[1]);

  return (leavesHomeRank ? 14 : 0) + (entersCenter ? 10 : 0);
}

function materialBalance(fen: string, side: "white" | "black") {
  const white = materialValue(fen, "white");
  const black = materialValue(fen, "black");
  return side === "white" ? white - black : black - white;
}

function materialValue(fen: string, side: "white" | "black") {
  const placement = fen.split(" ")[0];
  let total = 0;

  for (const char of placement) {
    if (!/[pnbrqkPNBRQK]/.test(char)) {
      continue;
    }

    const isWhitePiece = char === char.toUpperCase();
    if ((side === "white") !== isWhitePiece) {
      continue;
    }

    total += pieceValue(char);
  }

  return total;
}

function pieceValue(piece: string) {
  const type = pieceType(piece.toLowerCase());
  return type === "king" ? 0 : PIECE_PRICES[type];
}

function pieceType(piece: string): PieceType {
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
      throw new Error(`Unknown piece: ${piece}`);
  }
}

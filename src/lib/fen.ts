import type { PieceType } from "../../convex/lib/royale";

export type BoardPiece = {
  color: "white" | "black";
  type: PieceType;
  symbol: string;
};

export type BoardPieces = Record<string, BoardPiece>;

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const SYMBOL_TO_TYPE: Record<string, PieceType> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

export function parseFenPlacement(fen: string): BoardPieces {
  const placement = fen.trim().split(/\s+/)[0] ?? "";
  const ranks = placement.split("/");
  if (ranks.length !== 8) {
    throw new Error("FEN placement must contain 8 ranks.");
  }

  const pieces: BoardPieces = {};
  ranks.forEach((rankText, rankIndex) => {
    const rank = 8 - rankIndex;
    let fileIndex = 0;

    for (const symbol of rankText) {
      if (/\d/.test(symbol)) {
        fileIndex += Number(symbol);
        continue;
      }

      const type = SYMBOL_TO_TYPE[symbol.toLowerCase()];
      if (type === undefined || fileIndex >= FILES.length) {
        throw new Error(`FEN rank ${rank} must contain 8 files.`);
      }

      const square = `${FILES[fileIndex]}${rank}`;
      pieces[square] = {
        color: symbol === symbol.toUpperCase() ? "white" : "black",
        type,
        symbol,
      };
      fileIndex += 1;
    }

    if (fileIndex !== 8) {
      throw new Error(`FEN rank ${rank} must contain 8 files.`);
    }
  });

  return pieces;
}

export function getFenSideToMove(fen: string) {
  return fen.trim().split(/\s+/)[1] === "b" ? "black" : "white";
}

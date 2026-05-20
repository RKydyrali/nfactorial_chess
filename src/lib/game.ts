import type { Id } from "../../convex/_generated/dataModel";
import type { PieceType } from "../../convex/lib/royale";

export const PIECE_TYPES = [
  "king",
  "queen",
  "rook",
  "bishop",
  "knight",
  "pawn",
] as const satisfies PieceType[];

export const SHOP_PIECES = [
  "pawn",
  "knight",
  "bishop",
  "rook",
  "queen",
] as const satisfies PieceType[];

export const PIECE_PRICES: Record<PieceType, number> = {
  king: 0,
  queen: 9,
  rook: 5,
  bishop: 3,
  knight: 3,
  pawn: 1,
};

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const SETUP_RANKS = ["2", "1"] as const;

export type PublicPlayer = {
  id: Id<"players">;
  currentMatchId?: Id<"matches">;
  currentSeriesId?: Id<"series">;
  username: string;
  isHost: boolean;
  isBot: boolean;
  isConnected: boolean;
  isEliminated: boolean;
  wins: number;
  roundNumber: number;
  setupLocked: boolean;
  selectedFrame?: {
    frameName: string;
    imageUrl?: string;
  };
};

export type PlayerPiece = {
  _id: Id<"pieces">;
  type: PieceType;
  cost: number;
  localSquare?: string;
  isPlaced: boolean;
};

export function pieceAsset(pieceType: PieceType, color: "white" | "black" = "white") {
  return `/royale-assets/classic/${color}/${pieceType}.png`;
}

export function getPlacementHint(pieceType: PieceType, square: string) {
  const rank = square[1];
  if (pieceType === "king" && rank !== "1") {
    return "King must stay on rank 1.";
  }
  if (pieceType === "pawn" && rank !== "2") {
    return "Pawns must stay on rank 2.";
  }
  if (pieceType !== "king" && pieceType !== "pawn" && rank !== "1" && rank !== "2") {
    return "Pieces can only use local ranks 1-2.";
  }
  return null;
}

export function rewardForRound(roundNumber: number) {
  return 5 + roundNumber;
}

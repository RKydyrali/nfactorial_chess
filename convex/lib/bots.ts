import { PIECE_PRICES, type LocalSquare, type PieceType } from "./royale";

export type BotPlan = {
  purchases: Exclude<PieceType, "king">[];
  placements: Array<{ type: PieceType; localSquare: LocalSquare }>;
};

const PURCHASE_PRIORITY = ["queen", "rook", "bishop", "knight", "pawn"] as const;
const DEFAULT_SQUARES: Record<PieceType, LocalSquare[]> = {
  king: ["e1"],
  queen: ["d1"],
  rook: ["a1", "h1"],
  bishop: ["c1", "f1"],
  knight: ["b1", "g1"],
  pawn: ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"],
};

export function createDeterministicBotPlan({ budget }: { budget: number }): BotPlan {
  const purchases: BotPlan["purchases"] = [];
  const placements: BotPlan["placements"] = [{ type: "king", localSquare: "e1" }];
  const usedSquares = new Set<LocalSquare>(["e1"]);
  let remainingBudget = budget;

  for (const type of PURCHASE_PRIORITY) {
    while (remainingBudget >= PIECE_PRICES[type] && hasOpenSquare(type, usedSquares)) {
      const square = nextSquare(type, usedSquares);
      if (square === null) {
        break;
      }
      purchases.push(type);
      placements.push({ type, localSquare: square });
      usedSquares.add(square);
      remainingBudget -= PIECE_PRICES[type];
    }
  }

  return { purchases, placements };
}

export function parseBotPlan(rawContent: string): BotPlan | null {
  try {
    const parsed = JSON.parse(rawContent) as Partial<BotPlan>;
    if (!Array.isArray(parsed.purchases) || !Array.isArray(parsed.placements)) {
      return null;
    }
    if (!parsed.purchases.every(isPurchasablePiece)) {
      return null;
    }
    if (
      !parsed.placements.every(
        (placement) =>
          placement !== null &&
          typeof placement === "object" &&
          isPieceType(placement.type) &&
          isLocalSquare(placement.localSquare),
      )
    ) {
      return null;
    }

    return {
      purchases: parsed.purchases,
      placements: parsed.placements,
    };
  } catch {
    return null;
  }
}

function hasOpenSquare(type: PieceType, usedSquares: Set<LocalSquare>) {
  return DEFAULT_SQUARES[type].some((square) => !usedSquares.has(square));
}

function nextSquare(type: PieceType, usedSquares: Set<LocalSquare>) {
  return DEFAULT_SQUARES[type].find((square) => !usedSquares.has(square)) ?? null;
}

function isPurchasablePiece(value: unknown): value is Exclude<PieceType, "king"> {
  return value === "pawn" || value === "knight" || value === "bishop" || value === "rook" || value === "queen";
}

function isPieceType(value: unknown): value is PieceType {
  return value === "king" || isPurchasablePiece(value);
}

function isLocalSquare(value: unknown): value is LocalSquare {
  return typeof value === "string" && /^[a-h][1-8]$/.test(value);
}

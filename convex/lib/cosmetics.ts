import type { PieceType } from "./royale";

export type CosmeticRarity = "common" | "rare" | "epic" | "legendary";
export type CosmeticKind = "piece" | "scene";

export type StarterCosmeticAsset = {
  kind: "piece";
  pieceType: PieceType;
  skinName: string;
  theme: string;
  rarity: CosmeticRarity;
  prompt: string;
  imageUrl: string;
  createdAt: number;
};

const STYLE_GUIDE =
  "clean standard digital chess piece icon, ordinary chess.com-like readability, centered object, transparent background, soft studio lighting, simple warm ivory material, crisp silhouette, no text, no watermark, no humans";

const SILHOUETTES: Record<PieceType, string> = {
  king: "standard chess king with a crown and cross-like royal top silhouette",
  queen: "standard chess queen, taller and elegant with a crown-like top",
  rook: "standard chess rook that clearly looks like a castle tower",
  bishop: "standard chess bishop with a tall body and clear cut, gem, or slit motif",
  knight: "standard horse-head chess knight with a readable mane and muzzle",
  pawn: "standard chess pawn, simple, small, rounded, and readable",
};

const STARTER_CREATED_AT = 1767225600000;

export function generatePieceSkinPrompt(
  pieceType: PieceType,
  theme: string,
  rarity: CosmeticRarity,
) {
  return [
    `Create a ${rarity} ${pieceType} skin for Chess Royale Playoff.`,
    `Silhouette requirement: ${SILHOUETTES[pieceType]}.`,
    `Theme: ${theme}.`,
    `Art direction: ${STYLE_GUIDE}.`,
    "Transparent background, centered object, same three-quarter camera angle, same lighting direction, consistent size and padding.",
    "No text, no humans, no board, no extra objects.",
    "Must remain readable at 48px, 64px, and 96px.",
    "Cosmetic asset only; do not imply rule changes or gameplay effects.",
  ].join(" ");
}

export function generateScenePrompt(
  scene: "landingHero" | "shopCard" | "championTrophy" | "battleArena",
) {
  const prompts = {
    landingHero:
      "Wide landing page hero for Chess Royale Playoff: a royal cyber chess tournament arena with a glowing crowned chess army, cinematic dark navy atmosphere, gold/violet/icy blue accents, no text, no humans, no watermark.",
    shopCard:
      "Reusable shop card background for collectible chess pieces: dark royal cyber forge surface, subtle crystalline geometry, gold/violet/icy blue rim light, center kept clean for an item, no text, no humans, no watermark.",
    championTrophy:
      "Tournament champion trophy icon: royal chess crown trophy, dark fantasy cyber metal, gold/violet/icy blue glow, centered object, transparent background, no text, no humans, no watermark.",
    battleArena:
      "Battle arena background for an autoplay chess match: royal cyber chess arena, readable board-lit stage, deep navy shadows, restrained gold/violet/icy blue lighting, no text, no humans, no watermark.",
  };
  return prompts[scene];
}

export function getStarterCosmeticAssets(): StarterCosmeticAsset[] {
  const pieces: PieceType[] = [
    "king",
    "queen",
    "rook",
    "bishop",
    "knight",
    "pawn",
  ];

  return pieces.map((pieceType) => ({
    kind: "piece" as const,
    pieceType,
    skinName: `Classic ${capitalize(pieceType)}`,
    theme: "classic chess set",
    rarity: "common" as const,
    prompt: generatePieceSkinPrompt(pieceType, "classic chess set", "common"),
    imageUrl: `/royale-assets/pieces/${pieceType}.png`,
    createdAt: STARTER_CREATED_AT,
  }));
}

function capitalize(value: string) {
  return `${value[0].toUpperCase()}${value.slice(1)}`;
}

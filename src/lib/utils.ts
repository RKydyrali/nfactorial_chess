import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Extract a user-friendly message from a Convex server error.
 * Convex wraps server errors in a blob like:
 *   [CONVEX M(royale:buyPiece)] [Request ID: ...] Server Error Uncaught Error: ACTUAL MESSAGE\n    at ...\n  Called by client
 * This function pulls out just the ACTUAL MESSAGE.
 */
export function getErrorMessage(error: unknown): string {
  let raw: string;

  if (error instanceof Error) {
    raw = error.message;
  } else if (typeof error === "string") {
    raw = error;
  } else {
    return "Something went wrong.";
  }

  // 1. Try to extract from Convex server-error format
  //    "...Server Error Uncaught Error: <msg>\n    at ..."
  const serverMatch = raw.match(
    /Server Error Uncaught Error:\s*([\s\S]*?)(?=\n\s+at\s|\s+Called by\s|$)/
  );
  if (serverMatch) {
    const cleaned = serverMatch[1].trim();
    if (cleaned.length > 0) return cleaned;
  }

  // 2. Fallback: any "Uncaught Error:" prefix
  const uncaughtMatch = raw.match(
    /Uncaught Error:\s*([\s\S]*?)(?=\n\s+at\s|\s+Called by\s|$)/
  );
  if (uncaughtMatch) {
    const cleaned = uncaughtMatch[1].trim();
    if (cleaned.length > 0) return cleaned;
  }

  // 3. Strip the leading [CONVEX ...] / Request ID noise entirely
  const stripped = raw
    .replace(/^\[CONVEX\s+[^\]]+\]\s*/gm, "")
    .replace(/\[Request ID:\s*[a-f0-9]+\]\s*/gi, "")
    .replace(/Server Error\s*/gi, "")
    .replace(/Called by\s+(client|server)\s*$/i, "")
    .trim();

  if (stripped.length > 0 && stripped !== raw.trim()) {
    return stripped;
  }

  // 4. Return as-is if nothing matched
  return raw.trim() || "Something went wrong.";
}

export function formatCode(value: string) {
  return value.trim().toUpperCase();
}

export function getAvatarImage(avatarIndex: number): string {
  return `/avatars/${avatarIndex}.png`;
}

export function getPieceImage(piece: { type: string; color: string }): string {
  const color = piece.color === "white" ? "w" : "b";
  const type = piece.type.toLowerCase();
  return `/pieces/${color}-${type}.png`;
}

export function isLightSquare(square: string): boolean {
  const file = square.charCodeAt(0) - 97;
  const rank = parseInt(square[1]) - 1;
  return (file + rank) % 2 === 0;
}

export function getSquareColor(square: string): string {
  return isLightSquare(square) ? "#1A2332" : "#0F172A";
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

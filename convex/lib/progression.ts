export type SubscriptionStatus =
  | "incomplete"
  | "incomplete_expired"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "unpaid"
  | "paused";

export const DEFAULT_ELO = 1200;
export const ELO_K_FACTOR = 32;

export const KAZAKHSTAN_CITIES = [
  "Almaty",
  "Astana",
  "Shymkent",
  "Karaganda",
  "Aktobe",
  "Taraz",
  "Pavlodar",
  "Oskemen",
  "Semey",
  "Atyrau",
  "Kostanay",
  "Kyzylorda",
  "Oral",
  "Petropavl",
  "Aktau",
  "Turkistan",
  "Kokshetau",
  "Taldykorgan",
] as const;

export type KazakhstanCity = (typeof KAZAKHSTAN_CITIES)[number];

export function applyEloResult(
  whiteRating: number,
  blackRating: number,
  winnerSide: "white" | "black",
  kFactor = ELO_K_FACTOR,
) {
  const expectedWhite = expectedScore(whiteRating, blackRating);
  const expectedBlack = expectedScore(blackRating, whiteRating);
  const actualWhite = winnerSide === "white" ? 1 : 0;
  const actualBlack = winnerSide === "black" ? 1 : 0;
  const whiteDelta = Math.round(kFactor * (actualWhite - expectedWhite));
  const blackDelta = Math.round(kFactor * (actualBlack - expectedBlack));

  return {
    whiteRating: whiteRating + whiteDelta,
    blackRating: blackRating + blackDelta,
    whiteDelta,
    blackDelta,
  };
}

export function calculateMatchXp({
  durationMs,
  wonSeries,
  wonTournament,
}: {
  durationMs: number;
  wonSeries: boolean;
  wonTournament: boolean;
}) {
  const durationMinutes = Math.floor(Math.max(0, durationMs) / 60_000);
  const playtimeXp = Math.max(1, Math.min(durationMinutes, 240));
  return playtimeXp + (wonSeries ? 25 : 0) + (wonTournament ? 100 : 0);
}

export function canUploadCustomFigure(status?: SubscriptionStatus | null) {
  return status === "active" || status === "trialing";
}

function expectedScore(rating: number, opponentRating: number) {
  return 1 / (1 + 10 ** ((opponentRating - rating) / 400));
}

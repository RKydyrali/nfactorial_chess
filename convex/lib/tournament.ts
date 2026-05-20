export type BestOf = 1 | 3 | 5;
export type SeriesSide = "white" | "black";

export type SeriesResolution =
  | { decided: false }
  | {
      decided: true;
      winnerSide: SeriesSide;
      loserSide: SeriesSide;
    };

export type PlayoffRound<T> = {
  byes: T[];
  pairs: Array<{ playerWhiteId: T; playerBlackId: T }>;
};

const SUPPORTED_BEST_OF = [1, 3, 5] as const;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 16;

export function isSupportedPlayerCount(count: number): boolean {
  return Number.isInteger(count) && count >= MIN_PLAYERS && count <= MAX_PLAYERS && count % 2 === 0;
}

export function isSupportedBestOf(value: number): value is BestOf {
  return SUPPORTED_BEST_OF.includes(value as BestOf);
}

export function getRequiredWins(bestOf: BestOf): number {
  return Math.floor(bestOf / 2) + 1;
}

export function resolveSeries({
  bestOf,
  whiteWins,
  blackWins,
}: {
  bestOf: BestOf;
  whiteWins: number;
  blackWins: number;
}): SeriesResolution {
  const requiredWins = getRequiredWins(bestOf);
  if (whiteWins >= requiredWins) {
    return { decided: true, winnerSide: "white", loserSide: "black" };
  }
  if (blackWins >= requiredWins) {
    return { decided: true, winnerSide: "black", loserSide: "white" };
  }
  return { decided: false };
}

export function getBestOfForStage({
  activePlayers,
  roomBestOf,
}: {
  activePlayers: number;
  roomBestOf: BestOf;
}): BestOf {
  return activePlayers === 2 ? 1 : roomBestOf;
}

export function generatePlayoffRound<T>(
  playerIds: T[],
  shuffle: (playerIds: T[]) => T[] = shuffleCopy,
): PlayoffRound<T> {
  if (!isSupportedPlayerCount(playerIds.length)) {
    throw new Error("Player count must be an even number from 2 to 16.");
  }

  const seeded = shuffle([...playerIds]);
  const bracketSize = nextPowerOfTwo(seeded.length);
  const byeCount = bracketSize - seeded.length;
  const byes = seeded.slice(0, byeCount);
  const competitors = seeded.slice(byeCount);
  const pairs: PlayoffRound<T>["pairs"] = [];

  for (let index = 0; index < competitors.length; index += 2) {
    pairs.push({
      playerWhiteId: competitors[index],
      playerBlackId: competitors[index + 1],
    });
  }

  return { byes, pairs };
}

function nextPowerOfTwo(value: number): number {
  let power = 1;
  while (power < value) {
    power *= 2;
  }
  return power;
}

function shuffleCopy<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

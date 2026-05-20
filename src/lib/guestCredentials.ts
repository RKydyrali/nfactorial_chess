export type GuestCredentials = {
  guestToken: string;
  playerId: string;
  sessionId: string;
  username: string;
  createdAt: number;
};

const GUEST_NAMESPACE = "chess-royale:guest";

export function buildGuestCredentialKey(inviteCode: string) {
  return `${GUEST_NAMESPACE}:${normalizeInviteCode(inviteCode)}`;
}

export function createGuestToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function readGuestCredentials(
  storage: Storage,
  inviteCode: string,
): GuestCredentials | null {
  const raw = storage.getItem(buildGuestCredentialKey(inviteCode));
  if (raw === null) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isGuestCredentials(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeGuestCredentials(
  storage: Storage,
  inviteCode: string,
  credentials: GuestCredentials,
) {
  storage.setItem(
    buildGuestCredentialKey(inviteCode),
    JSON.stringify(credentials),
  );
}

export function getOrCreateGuestCredentials(
  storage: Storage,
  inviteCode: string,
  seed: Omit<GuestCredentials, "guestToken" | "createdAt">,
) {
  const existing = readGuestCredentials(storage, inviteCode);
  if (existing !== null) {
    return existing;
  }

  const credentials: GuestCredentials = {
    ...seed,
    guestToken: createGuestToken(),
    createdAt: Date.now(),
  };
  writeGuestCredentials(storage, inviteCode, credentials);
  return credentials;
}

export function normalizeInviteCode(inviteCode: string) {
  return inviteCode.trim().toUpperCase();
}

function isGuestCredentials(value: unknown): value is GuestCredentials {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.guestToken === "string" &&
    /^[a-f0-9]{64}$/.test(candidate.guestToken) &&
    typeof candidate.playerId === "string" &&
    typeof candidate.sessionId === "string" &&
    typeof candidate.username === "string" &&
    typeof candidate.createdAt === "number"
  );
}

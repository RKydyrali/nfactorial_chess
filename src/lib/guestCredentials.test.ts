import { describe, expect, it } from "vitest";
import {
  buildGuestCredentialKey,
  createGuestToken,
  readGuestCredentials,
  writeGuestCredentials,
} from "./guestCredentials";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length() {
    return this.values.size;
  }

  clear() {
    this.values.clear();
  }

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  key(index: number) {
    return Array.from(this.values.keys())[index] ?? null;
  }

  removeItem(key: string) {
    this.values.delete(key);
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

describe("guest credential storage", () => {
  it("uses a namespaced per-invite storage key", () => {
    expect(buildGuestCredentialKey(" royal8 ")).toBe(
      "chess-royale:guest:ROYAL8",
    );
  });

  it("generates high entropy hex guest tokens", () => {
    const token = createGuestToken();

    expect(token).toMatch(/^[a-f0-9]{64}$/);
  });

  it("round-trips guest credentials without exposing malformed values", () => {
    const storage = new MemoryStorage();
    const credentials = {
      guestToken: "a".repeat(64),
      playerId: "player_123",
      sessionId: "session_123",
      username: "Astra",
      createdAt: 1767225600000,
    };

    writeGuestCredentials(storage, "royal8", credentials);

    expect(readGuestCredentials(storage, "ROYAL8")).toEqual(credentials);

    storage.setItem(buildGuestCredentialKey("ROYAL8"), "{bad json");
    expect(readGuestCredentials(storage, "ROYAL8")).toBeNull();
  });
});

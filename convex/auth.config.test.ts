import { describe, expect, test } from "vitest";
import config from "./auth.config";

describe("Convex auth config", () => {
  test("uses a real Clerk issuer domain", () => {
    expect(config.providers[0].domain).toMatch(
      /^https:\/\/.+\.clerk\.accounts\.dev$/,
    );
    expect(config.providers[0].domain).not.toContain("placeholder");
    expect(config.providers[0].applicationID).toBe("convex");
  });
});

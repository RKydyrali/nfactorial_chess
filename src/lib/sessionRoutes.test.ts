import { describe, expect, it } from "vitest";
import {
  getSessionRouteInfo,
  isLeavingSession,
} from "./sessionRoutes";

describe("session route helpers", () => {
  it("detects session ids across game routes", () => {
    expect(getSessionRouteInfo("/room/session-1")).toEqual({
      kind: "session",
      sessionId: "session-1",
    });
    expect(getSessionRouteInfo("/shop/session-1")).toEqual({
      kind: "session",
      sessionId: "session-1",
    });
    expect(getSessionRouteInfo("/setup/session-1")).toEqual({
      kind: "session",
      sessionId: "session-1",
    });
    expect(getSessionRouteInfo("/results/session-1")).toEqual({
      kind: "session",
      sessionId: "session-1",
    });
  });

  it("treats watch routes as part of the current session when session context is known", () => {
    expect(getSessionRouteInfo("/watch/match-1", "session-1")).toEqual({
      kind: "session",
      sessionId: "session-1",
    });
  });

  it("blocks navigation out of an unfinished session but allows same-session navigation", () => {
    expect(isLeavingSession("/room/session-1", "/", "session-1")).toBe(true);
    expect(isLeavingSession("/setup/session-1", "/shop/session-1", "session-1")).toBe(false);
    expect(isLeavingSession("/watch/match-1", "/results/session-1", "session-1")).toBe(false);
    expect(isLeavingSession("/results/session-1", "/room/session-2", "session-1")).toBe(true);
  });
});

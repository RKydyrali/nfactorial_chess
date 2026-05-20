export type SessionRouteInfo =
  | { kind: "session"; sessionId: string }
  | { kind: "other" };

const SESSION_PATH_PREFIXES = new Set(["room", "shop", "setup", "results"]);

export function getSessionRouteInfo(
  pathname: string,
  currentSessionId?: string,
): SessionRouteInfo {
  const [prefix, id] = pathname.replace(/^\/+/, "").split("/");
  if (prefix === "watch" && currentSessionId !== undefined) {
    return { kind: "session", sessionId: currentSessionId };
  }
  if (prefix !== undefined && id !== undefined && SESSION_PATH_PREFIXES.has(prefix)) {
    return { kind: "session", sessionId: id };
  }
  return { kind: "other" };
}

export function isLeavingSession(
  currentPathname: string,
  nextPathname: string,
  currentSessionId: string,
) {
  const current = getSessionRouteInfo(currentPathname, currentSessionId);
  if (current.kind !== "session") {
    return false;
  }

  const next = getSessionRouteInfo(nextPathname, currentSessionId);
  return next.kind !== "session" || next.sessionId !== current.sessionId;
}

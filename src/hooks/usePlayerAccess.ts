import { useConvexAuth, useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { readGuestCredentials } from "../lib/guestCredentials";

export function usePlayerAccess(sessionId: Id<"sessions">) {
  const { isAuthenticated: isConvexAuthenticated } = useConvexAuth();
  const sessionSnapshot = useQuery(api.royale.getSessionSnapshot, { sessionId });
  const credentials =
    sessionSnapshot?.session.code === undefined
      ? null
      : readGuestCredentials(localStorage, sessionSnapshot.session.code);

  const hostPlayer = useMemo(
    () => sessionSnapshot?.players.find((player) => player.isHost) ?? null,
    [sessionSnapshot?.players],
  );

  const playerId =
    isConvexAuthenticated && hostPlayer !== null
      ? hostPlayer.id
      : (credentials?.playerId as Id<"players"> | undefined);

  return {
    credentials,
    guestToken: isConvexAuthenticated ? undefined : credentials?.guestToken,
    isHost: Boolean(isConvexAuthenticated && hostPlayer !== null),
    playerId,
    sessionSnapshot,
  };
}

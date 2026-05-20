import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { AlertTriangle, LogOut, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useBeforeUnload, useBlocker, useLocation } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { readGuestCredentials } from "../lib/guestCredentials";
import { getSessionRouteInfo, isLeavingSession } from "../lib/sessionRoutes";
import { getErrorMessage } from "../lib/utils";
import { Button } from "./ui/Button";

export function SessionLeaveGuard() {
  const location = useLocation();
  const { isAuthenticated } = useConvexAuth();
  const leaveSession = useMutation(api.royale.leaveSession);
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const routeInfo = getSessionRouteInfo(location.pathname);
  const watchMatchId = getWatchMatchId(location.pathname);
  const matchSnapshot = useQuery(
    api.royale.getMatchSnapshot,
    routeInfo.kind === "other" && watchMatchId !== undefined
      ? { matchId: watchMatchId as Id<"matches"> }
      : "skip",
  );
  const sessionId =
    routeInfo.kind === "session"
      ? routeInfo.sessionId
      : matchSnapshot?.match.sessionId;
  const typedSessionId = sessionId as Id<"sessions"> | undefined;
  const sessionSnapshot = useQuery(
    api.royale.getSessionSnapshot,
    typedSessionId === undefined ? "skip" : { sessionId: typedSessionId },
  );

  const credentials =
    sessionSnapshot?.session.code === undefined
      ? null
      : readGuestCredentials(localStorage, sessionSnapshot.session.code);
  const hostPlayer = useMemo(
    () => sessionSnapshot?.players.find((player) => player.isHost) ?? null,
    [sessionSnapshot?.players],
  );
  const playerId =
    isAuthenticated && hostPlayer !== null
      ? hostPlayer.id
      : (credentials?.playerId as Id<"players"> | undefined);
  const guestToken = isAuthenticated ? undefined : credentials?.guestToken;
  const shouldGuard =
    typedSessionId !== undefined &&
    playerId !== undefined &&
    sessionSnapshot?.session.status !== "finished";

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (!shouldGuard || typedSessionId === undefined) {
      return false;
    }
    return isLeavingSession(
      currentLocation.pathname,
      nextLocation.pathname,
      typedSessionId,
    );
  });

  useBeforeUnload(
    useCallback(
      (event) => {
        if (!shouldGuard) {
          return;
        }
        event.preventDefault();
        event.returnValue = "";
      },
      [shouldGuard],
    ),
    { capture: true },
  );

  async function handleConfirmLeave() {
    if (typedSessionId === undefined || playerId === undefined) {
      blocker.proceed?.();
      return;
    }

    setIsLeaving(true);
    setError(null);
    try {
      await leaveSession({
        sessionId: typedSessionId,
        playerId,
        guestToken,
      });
      blocker.proceed?.();
    } catch (caught) {
      setError(getErrorMessage(caught));
      setIsLeaving(false);
    }
  }

  function handleStay() {
    setError(null);
    blocker.reset?.();
  }

  if (blocker.state !== "blocked") {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-[#020617]/75 p-4 backdrop-blur-md">
      <div
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-white/10 bg-[#0B1120] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_90px_-32px_rgba(0,0,0,0.85)]"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-amber-200/30 bg-amber-200/10">
              <AlertTriangle className="size-5 text-amber-200" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-50">
                Leave this game?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                You are still in this session. Leaving now will remove your seat before
                the game starts, or mark you disconnected during an active match.
              </p>
            </div>
          </div>
          <button
            aria-label="Stay in game"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.03] text-slate-300 transition hover:bg-white/[0.08] hover:text-slate-50"
            disabled={isLeaving}
            onClick={handleStay}
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>

        {error !== null && (
          <p className="mt-4 rounded-md border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button disabled={isLeaving} onClick={handleStay} variant="ghost">
            Stay
          </Button>
          <Button
            disabled={isLeaving}
            icon={<LogOut className="size-4" />}
            onClick={handleConfirmLeave}
            variant="danger"
          >
            {isLeaving ? "Leaving" : "Leave game"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function getWatchMatchId(pathname: string) {
  const [prefix, id] = pathname.replace(/^\/+/, "").split("/");
  return prefix === "watch" ? id : undefined;
}

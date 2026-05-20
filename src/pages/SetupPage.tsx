import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { MainPageButton } from "../components/MainPageButton";
import { PieceInventory } from "../components/PieceInventory";
import { SetupBoard } from "../components/SetupBoard";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { usePlayerAccess } from "../hooks/usePlayerAccess";
import { getErrorMessage } from "../lib/utils";

export function SetupPage() {
  const { sessionId } = useParams();
  const typedSessionId = sessionId as Id<"sessions">;
  const { playerId, guestToken } = usePlayerAccess(typedSessionId);
  const snapshot = useQuery(
    api.royale.getPlayerSnapshot,
    sessionId === undefined || playerId === undefined
      ? "skip"
      : { sessionId: typedSessionId, playerId, guestToken },
  );
  const placePiece = useMutation(api.royale.placePiece);
  const removePiece = useMutation(api.royale.removePieceFromBoard);
  const validateBoard = useMutation(api.royale.validateBoard);
  const lockSetup = useMutation(api.royale.lockSetup);
  const [validation, setValidation] = useState<string[]>([]);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);

  async function handlePlace(pieceId: Id<"pieces">, localSquare: string) {
    if (snapshot === undefined) return;
    try {
      await placePiece({
        sessionId: snapshot.session._id,
        playerId: snapshot.player._id,
        guestToken,
        pieceId,
        localSquare,
      });
      setToast({ text: `Placed on ${localSquare}.`, isError: false });
      setValidation([]);
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function handleRemove(pieceId: Id<"pieces">) {
    if (snapshot === undefined) return;
    try {
      await removePiece({
        sessionId: snapshot.session._id,
        playerId: snapshot.player._id,
        guestToken,
        pieceId,
      });
      setToast({ text: "Piece returned to inventory.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function handleValidate() {
    if (snapshot === undefined) return;
    try {
      const result = await validateBoard({
        sessionId: snapshot.session._id,
        playerId: snapshot.player._id,
        guestToken,
      });
      setValidation(result.errors);
      setToast({
        text: result.ok ? "Setup is valid." : "Setup needs changes.",
        isError: !result.ok,
      });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  async function handleLock() {
    if (snapshot === undefined) return;
    try {
      await lockSetup({
        sessionId: snapshot.session._id,
        playerId: snapshot.player._id,
        guestToken,
      });
      setToast({ text: "Setup locked. Waiting for match reveal.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  if (snapshot === undefined) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4">
        <div className="grid gap-4">
          <MainPageButton showLabel className="justify-self-center" />
          <GlassCard className="p-6 text-slate-300">Loading setup</GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url(/bg/battle.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-[#0B1120]/88" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        {/* Top Bar */}
        <div className="flex h-16 items-center justify-between border-b border-[#1E293B] bg-[#0B1120]/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to={`/room/${typedSessionId}`}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
            >
              <ArrowLeft size={18} />
            </Link>
            <MainPageButton />
            <span className="hidden text-sm font-semibold text-[#F1F5F9] sm:block">Setup</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="text-xs sm:text-sm">
              <Link to={`/shop/${typedSessionId}`}>← Shop</Link>
            </Button>
            {snapshot.match !== null && (
              <Button variant="ghost" className="text-xs sm:text-sm">
                <Link to={`/watch/${snapshot.match._id}`}>Watch →</Link>
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
                Secret setup
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
                Place your army.
              </h1>
            </div>

            {toast !== null && (
              <motion.p
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mb-5 rounded-md border p-3 text-sm ${
                  toast.isError
                    ? "border-rose-300/20 bg-rose-300/10 text-rose-100"
                    : "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
                }`}
              >
                {toast.text}
              </motion.p>
            )}

            <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
              <GlassCard className="p-5">
                <SetupBoard
                  locked={snapshot.player.setupLocked}
                  onPlace={handlePlace}
                  onRemove={handleRemove}
                  pieces={snapshot.pieces}
                />
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button icon={<CheckCircle2 className="size-4" />} onClick={handleValidate} variant="secondary">
                    Validate
                  </Button>
                  <Button disabled={snapshot.player.setupLocked} icon={<Lock className="size-4" />} onClick={handleLock}>
                    {snapshot.player.setupLocked ? "Locked" : "Lock setup"}
                  </Button>
                </div>
                {validation.length > 0 && (
                  <div className="mt-4 rounded-md border border-rose-300/20 bg-rose-300/10 p-3">
                    <p className="mb-2 text-sm font-semibold text-rose-100">Validation errors</p>
                    <ul className="grid gap-1 text-sm text-rose-100/85">
                      {validation.map((error) => (
                        <li key={error}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </GlassCard>
              <PieceInventory pieces={snapshot.pieces} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

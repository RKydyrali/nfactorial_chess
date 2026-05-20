import { useMutation, useQuery } from "convex/react";
import { Coins, Shield } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { PieceType } from "../../convex/lib/royale";
import { MainPageButton } from "../components/MainPageButton";
import { PieceCard } from "../components/PieceCard";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { usePlayerAccess } from "../hooks/usePlayerAccess";
import { PIECE_TYPES, SHOP_PIECES } from "../lib/game";
import { getErrorMessage } from "../lib/utils";

export function ShopPage() {
  const { sessionId } = useParams();
  const typedSessionId = sessionId as Id<"sessions">;
  const { playerId, guestToken, sessionSnapshot } = usePlayerAccess(typedSessionId);
  const snapshot = useQuery(
    api.royale.getPlayerSnapshot,
    sessionId === undefined || playerId === undefined
      ? "skip"
      : { sessionId: typedSessionId, playerId, guestToken },
  );
  const buyPiece = useMutation(api.royale.buyPiece);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);

  async function handleBuy(type: PieceType) {
    if (snapshot === undefined) {
      return;
    }
    try {
      const result = await buyPiece({
        sessionId: snapshot.session._id,
        playerId: snapshot.player._id,
        guestToken,
        type: type as Exclude<PieceType, "king">,
      });
      setToast({ text: `Bought ${type}. Budget now ${result.budget}.`, isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  if (snapshot === undefined) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4">
        <div className="grid gap-4">
          <MainPageButton showLabel className="justify-self-center" />
          <GlassCard className="p-6 text-slate-300">Loading shop access</GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url(/bg/shop.jpg)",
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
              <span className="text-sm font-bold">←</span>
            </Link>
            <MainPageButton />
            <span className="hidden text-sm font-semibold text-[#F1F5F9] sm:block">Shop</span>
          </div>
          <Button variant="secondary" className="text-xs sm:text-sm">
            <Link to={`/setup/${typedSessionId}`}>Go to setup →</Link>
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
                Piece shop
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
                Draft your secret army.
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

            <div className="mb-6 grid gap-3 sm:grid-cols-3">
              <GlassCard className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200/25 bg-amber-200/10">
                  <Coins className="size-5 text-amber-200" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Budget</p>
                  <p className="text-xl font-bold text-slate-50">{snapshot.player.budget}</p>
                </div>
              </GlassCard>
              <GlassCard className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-200/25 bg-cyan-200/10">
                  <Shield className="size-5 text-cyan-200" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Roster size</p>
                  <p className="text-xl font-bold text-slate-50">{snapshot.pieces.length}</p>
                </div>
              </GlassCard>
              <GlassCard className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1E293B] bg-[#151D2E]">
                  <span className="text-xs font-bold text-slate-400">ROOM</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Room</p>
                  <p className="truncate text-xl font-bold text-slate-50">
                    {sessionSnapshot?.session.roomName ?? snapshot.session.roomName}
                  </p>
                </div>
              </GlassCard>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {PIECE_TYPES.map((type) => (
                <PieceCard
                  budget={snapshot.player.budget}
                  disabled={snapshot.player.setupLocked || !SHOP_PIECES.includes(type as (typeof SHOP_PIECES)[number])}
                  key={type}
                  onBuy={() => handleBuy(type)}
                  type={type}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { motion } from "framer-motion";
import { Coins } from "lucide-react";
import type { PieceType } from "../../convex/lib/royale";
import { PIECE_PRICES, pieceAsset } from "../lib/game";
import { Button } from "./ui/Button";

export function PieceCard({
  type,
  budget,
  onBuy,
  disabled,
}: {
  type: PieceType;
  budget: number;
  onBuy: () => void;
  disabled?: boolean;
}) {
  const price = PIECE_PRICES[type];
  const canBuy = type !== "king" && budget >= price && !disabled;

  return (
    <motion.article
      className="group relative overflow-hidden rounded-lg border border-white/10 bg-[#151D2E]/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
      initial={{ opacity: 0, y: 16 }}
      transition={{ type: "spring", stiffness: 130, damping: 18 }}
      viewport={{ once: true }}
      whileHover={{ y: -4 }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      <div className="relative z-10">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold capitalize text-slate-50">{type}</h3>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              {type === "king" ? "Required" : "Roster piece"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/25 bg-amber-200/10 px-3 py-1 text-sm font-semibold text-amber-100">
            <Coins className="size-4" />
            {price}
          </span>
        </div>
        <div className="mb-4 grid aspect-square place-items-center rounded-md bg-white/[0.04]">
          <img
            alt={`${type} piece`}
            className="h-[82%] w-[82%] object-contain transition duration-300 group-hover:scale-105"
            src={pieceAsset(type)}
          />
        </div>
        <Button className="w-full" disabled={!canBuy} onClick={onBuy} variant="secondary">
          {type === "king" ? "Granted" : canBuy ? "Buy piece" : "Unavailable"}
        </Button>
      </div>
    </motion.article>
  );
}

import { AnimatePresence, motion } from "framer-motion";
import { FILES, pieceAsset } from "../lib/game";
import { parseFenPlacement } from "../lib/fen";
import { cn } from "../lib/utils";

const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

export function ChessBoard({
  fen,
  className,
  label = "Battle board",
}: {
  fen?: string;
  className?: string;
  label?: string;
}) {
  const pieces = fen === undefined ? {} : parseSafeFen(fen);

  return (
    <div className={cn("w-full", className)} aria-label={label}>
      <div className="grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-lg border-2 border-[#1E293B] shadow-2xl">
        {RANKS.flatMap((rank, rankIndex) =>
          FILES.map((file, fileIndex) => {
            const square = `${file}${rank}`;
            const isLight = (rankIndex + fileIndex) % 2 === 0;
            const piece = pieces[square];
            return (
              <div
                className={cn(
                  "relative grid aspect-square min-h-0 min-w-0 place-items-center",
                  isLight ? "bg-[#1A2332]" : "bg-[#0F172A]",
                )}
                key={square}
              >
                <span className="absolute bottom-1 left-1 text-[10px] font-semibold text-slate-400/40">
                  {square}
                </span>
                <AnimatePresence mode="popLayout">
                  {piece !== undefined && (
                    <motion.img
                      alt={`${piece.color} ${piece.type}`}
                      animate={{ opacity: 1, scale: 1 }}
                      className="relative z-10 h-[76%] w-[76%] object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)]"
                      exit={{ opacity: 0, scale: 0.82 }}
                      initial={{ opacity: 0, scale: 0.82 }}
                      key={`${square}-${piece.symbol}`}
                      layoutId={`${square}-${piece.symbol}`}
                      src={pieceAsset(piece.type, piece.color)}
                      transition={{ type: "spring", stiffness: 180, damping: 18 }}
                    />
                  )}
                </AnimatePresence>
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}

function parseSafeFen(fen: string) {
  try {
    return parseFenPlacement(fen);
  } catch {
    return {};
  }
}

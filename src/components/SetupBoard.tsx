import { ShieldAlert } from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import type { PlayerPiece } from "../lib/game";
import { FILES, SETUP_RANKS, getPlacementHint, pieceAsset } from "../lib/game";
import { cn } from "../lib/utils";

type SetupBoardProps = {
  pieces: PlayerPiece[];
  locked: boolean;
  onPlace: (pieceId: Id<"pieces">, localSquare: string) => void;
  onRemove: (pieceId: Id<"pieces">) => void;
};

export function SetupBoard({ pieces, locked, onPlace, onRemove }: SetupBoardProps) {
  const placedBySquare = new Map(
    pieces
      .filter((piece) => piece.isPlaced && piece.localSquare !== undefined)
      .map((piece) => [piece.localSquare, piece]),
  );

  function handleDrop(square: string, data: DataTransfer) {
    const pieceId = data.getData("pieceId") as Id<"pieces">;
    if (pieceId === "" || locked) {
      return;
    }
    onPlace(pieceId, square);
  }

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-8 overflow-hidden rounded-lg border-2 border-[#1E293B] bg-[#0B1120]">
        {SETUP_RANKS.flatMap((rank, rankIndex) =>
          FILES.map((file, fileIndex) => {
            const square = `${file}${rank}`;
            const piece = placedBySquare.get(square);
            const hint = piece === undefined ? null : getPlacementHint(piece.type, square);
            const isLight = (rankIndex + fileIndex) % 2 === 0;
            return (
              <div
                className={cn(
                  "relative grid aspect-square place-items-center border border-[#0B1120]/30",
                  isLight ? "bg-[#1A2332]" : "bg-[#0F172A]",
                  locked && "opacity-80",
                )}
                key={square}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDrop(square, event.dataTransfer);
                }}
              >
                <span className="absolute bottom-1 left-1 text-[10px] font-bold text-slate-400/40">
                  {square}
                </span>
                {piece !== undefined && (
                  <button
                    className="relative z-10 grid h-[82%] w-[82%] place-items-center rounded-md bg-transparent transition hover:bg-white/15 disabled:pointer-events-none"
                    disabled={locked}
                    draggable={!locked}
                    onClick={() => {
                      if (piece.type !== "king") {
                        onRemove(piece._id);
                      }
                    }}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("pieceId", piece._id);
                    }}
                    title={piece.type === "king" ? "King cannot be removed" : "Click to bench"}
                    type="button"
                  >
                    <img
                      alt={piece.type}
                      className="h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)]"
                      src={pieceAsset(piece.type)}
                    />
                  </button>
                )}
                {hint !== null && (
                  <ShieldAlert className="absolute right-1 top-1 size-3 text-rose-500" />
                )}
              </div>
            );
          }),
        )}
      </div>
      <p className="text-sm text-slate-400">
        Secret local setup. Drag pieces into ranks 1-2; click a placed non-king piece to
        return it to inventory. Convex validation is final.
      </p>
    </div>
  );
}

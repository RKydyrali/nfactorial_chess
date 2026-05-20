import type { PlayerPiece } from "../lib/game";
import { pieceAsset } from "../lib/game";
import { GlassCard } from "./ui/Card";

export function PieceInventory({ pieces }: { pieces: PlayerPiece[] }) {
  const bench = pieces.filter((piece) => !piece.isPlaced);

  return (
    <GlassCard className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-50">Inventory</h2>
        <span className="text-sm text-slate-500">{bench.length} ready</span>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-3 xl:grid-cols-4">
        {bench.map((piece) => (
          <div
            className="grid aspect-square cursor-grab place-items-center rounded-md border border-white/10 bg-white/[0.04] p-2 active:cursor-grabbing"
            draggable
            key={piece._id}
            onDragStart={(event) => {
              event.dataTransfer.setData("pieceId", piece._id);
            }}
            title={`Drag ${piece.type}`}
          >
            <img
              alt={piece.type}
              className="h-full w-full object-contain"
              src={pieceAsset(piece.type)}
            />
          </div>
        ))}
      </div>
      {bench.length === 0 && (
        <p className="rounded-md border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-500">
          All pieces are on the board.
        </p>
      )}
    </GlassCard>
  );
}

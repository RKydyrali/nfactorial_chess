import { useMutation, useQuery } from "convex/react";
import { Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { MainPageButton } from "../components/MainPageButton";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/Card";
import { Field } from "../components/ui/Field";
import { PIECE_TYPES } from "../lib/game";
import { getErrorMessage } from "../lib/utils";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function UploadsPage() {
  const subscription = useQuery(api.billingModel.getMySubscription, {});
  const skins = useQuery(api.uploads.getMyFigureSkins, {});
  const generateUploadUrl = useMutation(api.uploads.generateFigureUploadUrl);
  const saveUploadedFigureSkin = useMutation(api.uploads.saveUploadedFigureSkin);
  const [pieceType, setPieceType] = useState<(typeof PIECE_TYPES)[number]>("king");
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const [pending, setPending] = useState(false);
  const active = subscription?.status === "active" || subscription?.status === "trialing";

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("figure") as File | null;
    const skinName = String(form.get("skinName") ?? "").trim();
    if (file === null || file.size === 0) {
      setToast({ text: "Choose an image file.", isError: true });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setToast({ text: "Upload must be 4MB or smaller.", isError: true });
      return;
    }
    setPending(true);
    try {
      const uploadUrl = await generateUploadUrl({});
      const upload = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!upload.ok) {
        throw new Error("Upload failed.");
      }
      const { storageId } = (await upload.json()) as { storageId: Id<"_storage"> };
      await saveUploadedFigureSkin({
        pieceType,
        skinName: skinName || file.name,
        storageId,
        contentType: file.type,
      });
      event.currentTarget.reset();
      setToast({ text: "Custom figure uploaded.", isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/80">
            Custom figures
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-50">Uploads</h1>
          <p className="mt-3 max-w-2xl text-slate-400">
            Subscribers can upload PNG, WebP, or JPEG art for chess figures. Uploads are cosmetic only.
          </p>
        </div>
        <MainPageButton showLabel />
      </div>

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        <GlassCard className="p-5">
          <form className="grid gap-4" onSubmit={handleUpload}>
            <Field label="Skin name" name="skinName" placeholder="My neon queen" />
            <label className="grid gap-2 text-sm text-slate-200">
              <span className="font-medium">Piece type</span>
              <select
                className="min-h-11 rounded-md border border-white/10 bg-slate-950/75 px-3 text-slate-50"
                onChange={(event) => setPieceType(event.target.value as (typeof PIECE_TYPES)[number])}
                value={pieceType}
              >
                {PIECE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <input
              className="rounded-md border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300"
              name="figure"
              type="file"
              accept="image/png,image/webp,image/jpeg"
            />
            <Button disabled={!active || pending} icon={<Upload className="size-4" />} type="submit">
              {pending ? "Uploading" : "Upload figure"}
            </Button>
          </form>
          {!active && (
            <p className="mt-4 rounded-md border border-amber-200/20 bg-amber-200/10 p-3 text-sm text-amber-100">
              Active subscription required.
            </p>
          )}
          {toast !== null && (
            <p className={`mt-4 rounded-md border p-3 text-sm ${
              toast.isError
                ? "border-rose-300/20 bg-rose-300/10 text-rose-100"
                : "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
            }`}>
              {toast.text}
            </p>
          )}
        </GlassCard>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(skins ?? []).map((skin) => (
            <GlassCard className="p-4" key={skin._id}>
              {skin.imageUrl !== undefined && (
                <div className="mb-4 grid aspect-square place-items-center rounded-md bg-white/[0.04] p-4">
                  <img alt={skin.skinName} className="max-h-full max-w-full object-contain" src={skin.imageUrl} />
                </div>
              )}
              <h2 className="text-lg font-semibold text-slate-50">{skin.skinName}</h2>
              <p className="mt-1 text-sm capitalize text-slate-500">{skin.pieceType}</p>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
}

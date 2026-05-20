import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, Check, ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../../convex/_generated/api";
import { getStarterCosmeticAssets } from "../../convex/lib/cosmetics";
import type { PieceType } from "../../convex/lib/royale";
import { PageHeader } from "../components/AppShell";
import { GlassCard } from "../components/ui/Card";
import { PIECE_TYPES } from "../lib/game";
import { getErrorMessage } from "../lib/utils";
import type { Id } from "../../convex/_generated/dataModel";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function CosmeticsPage() {
  const skins = useQuery(api.uploads.getMyFigureSkins, {});
  const defaultSkins = useQuery(api.profiles.getMyDefaultSkins, {});
  const subscription = useQuery(api.billingModel.getMySubscription, {});
  const generateUploadUrl = useMutation(api.uploads.generateFigureUploadUrl);
  const saveUploadedFigureSkin = useMutation(api.uploads.saveUploadedFigureSkin);
  const setDefaultSkin = useMutation(api.profiles.setDefaultSkin);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const [uploadingType, setUploadingType] = useState<PieceType | null>(null);
  const fileRefs = useRef<Record<PieceType, HTMLInputElement | null>>({
    pawn: null,
    knight: null,
    bishop: null,
    rook: null,
    queen: null,
    king: null,
  });

  const active = subscription?.status === "active" || subscription?.status === "trialing";
  const starterAssets = getStarterCosmeticAssets();

  const skinsByType = Object.fromEntries(
    PIECE_TYPES.map((type) => {
      const starters = starterAssets.filter((a) => a.pieceType === type);
      const uploads = (skins ?? []).filter((s) => s.pieceType === type);
      return [type, { starters, uploads }];
    })
  ) as Record<
    PieceType,
    {
      starters: (typeof starterAssets);
      uploads: NonNullable<typeof skins>;
    }
  >;

  async function handleFileSelect(type: PieceType, file: File) {
    if (file.size === 0) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setToast({ text: "Upload must be 4MB or smaller.", isError: true });
      return;
    }
    setUploadingType(type);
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
        pieceType: type,
        skinName: file.name,
        storageId,
        contentType: file.type,
      });
      setToast({ text: `${type} skin uploaded.`, isError: false });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    } finally {
      setUploadingType(null);
    }
  }

  async function selectDefault(type: PieceType, imageUrl: string) {
    try {
      await setDefaultSkin({ pieceType: type, imageUrl });
    } catch (caught) {
      setToast({ text: getErrorMessage(caught), isError: true });
    }
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url(/bg/victory.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-[#0B1120]/88" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <div className="flex h-16 items-center px-4 sm:px-6">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
          >
            <ArrowLeft size={18} />
          </Link>
        </div>

        <div className="flex-1 px-4 pb-12 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <PageHeader
              eyebrow="Cosmetics"
              title="Figure skins"
              description="Choose your default skin for each piece type. Upload custom skins with an active subscription."
            />

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {PIECE_TYPES.map((type, index) => {
                const { starters, uploads } = skinsByType[type];
                const allSkins = [
                  ...starters.map((s) => ({ id: s.skinName, name: s.skinName, url: s.imageUrl })),
                  ...uploads.map((s) => ({ id: s._id, name: s.skinName, url: s.imageUrl ?? "" })),
                ];
                const currentDefault = defaultSkins?.[type] ?? starters[0]?.imageUrl;

                return (
                  <motion.div
                    key={type}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: index * 0.06 }}
                  >
                    <GlassCard className="p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-xl font-semibold capitalize text-slate-50">{type}</h2>
                        <button
                          disabled={!active || uploadingType === type}
                          onClick={() => fileRefs.current[type]?.click()}
                          className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md border border-cyan-200/25 bg-cyan-200/10 px-3 py-1.5 text-xs font-semibold text-cyan-50 transition hover:bg-cyan-200/18 disabled:pointer-events-none disabled:opacity-45"
                        >
                          {uploadingType === type ? (
                            "Uploading..."
                          ) : (
                            <>
                              <ImagePlus className="mr-1.5 size-4" />
                              Add skin
                            </>
                          )}
                        </button>
                        <input
                          ref={(el) => { fileRefs.current[type] = el; }}
                          accept="image/png,image/webp,image/jpeg"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFileSelect(type, file);
                            e.target.value = "";
                          }}
                          type="file"
                        />
                      </div>

                      {currentDefault && (
                        <div className="mb-4 grid aspect-square place-items-center rounded-md bg-white/[0.04] p-6">
                          <img
                            alt={`${type} default`}
                            className="max-h-full max-w-full object-contain"
                            src={currentDefault}
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-4 gap-2">
                        {allSkins.map((skin) => {
                          const isDefault = currentDefault === skin.url;
                          return (
                            <button
                              key={skin.id}
                              className={`relative grid aspect-square place-items-center rounded-md border p-2 transition ${
                                isDefault
                                  ? "border-[#3B82F6] bg-[#3B82F6]/10"
                                  : "border-white/10 bg-white/[0.04] hover:border-white/25"
                              }`}
                              onClick={() => selectDefault(type, skin.url)}
                              title={skin.name}
                            >
                              <img
                                alt={skin.name}
                                className="max-h-full max-w-full object-contain"
                                src={skin.url}
                              />
                              {isDefault && (
                                <div className="absolute right-1 top-1 rounded-full bg-[#3B82F6] p-0.5">
                                  <Check className="size-3 text-white" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {!active && (
                        <p className="mt-3 text-xs text-amber-200/70">
                          Subscription required to upload custom skins.
                        </p>
                      )}
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>

            {toast !== null && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-6 rounded-md border p-3 text-sm leading-6 ${
                  toast.isError
                    ? "border-rose-300/20 bg-rose-300/10 text-rose-100"
                    : "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
                }`}
              >
                {toast.text}
              </motion.p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

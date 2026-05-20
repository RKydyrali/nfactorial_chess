import { cn } from "../lib/utils";

type AvatarSize = "sm" | "md" | "lg";

const outerSizes: Record<AvatarSize, string> = {
  sm: "size-12",
  md: "size-20",
  lg: "size-28",
};

const plainSizes: Record<AvatarSize, string> = {
  sm: "size-9",
  md: "size-16",
  lg: "size-24",
};

export function ProfileAvatar({
  alt,
  className,
  frame,
  size = "md",
  src,
  statusClassName,
}: {
  alt: string;
  className?: string;
  frame?: { frameName: string; imageUrl?: string };
  size?: AvatarSize;
  src: string;
  statusClassName?: string;
}) {
  if (frame?.imageUrl === undefined) {
    return (
      <img
        alt={alt}
        className={cn(
          plainSizes[size],
          "rounded-full border-2 object-cover",
          statusClassName ?? "border-white/10",
          className,
        )}
        src={src}
      />
    );
  }

  return (
    <div
      className={cn(
        outerSizes[size],
        "relative shrink-0 overflow-visible",
        className,
      )}
      title={frame.frameName}
    >
      <img
        alt={alt}
        className="absolute inset-0 rounded-full bg-slate-950 object-cover"
        src={src}
      />
      <img
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.35)]"
        src={frame.imageUrl}
      />
    </div>
  );
}

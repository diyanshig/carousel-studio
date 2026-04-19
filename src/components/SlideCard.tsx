import { forwardRef } from "react";
import type { Slide, BrandKit, Format } from "@/lib/types";
import { FORMATS } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SlideCardProps {
  slide: Slide;
  brand: BrandKit;
  index: number;
  total: number;
  className?: string;
  /** Render at fixed export resolution. When false, fits container responsively. */
  exportSize?: boolean;
  format?: Format;
}

export const SlideCard = forwardRef<HTMLDivElement, SlideCardProps>(function SlideCard(
  { slide, brand, index, total, className, exportSize, format = "carousel" },
  ref
) {
  const spec = FORMATS[format];
  const isHook = slide.kind === "hook";
  const isTakeaway = slide.kind === "takeaway";
  const isQuote = slide.kind === "quote";
  const isStat = slide.kind === "stat";

  // Color rotation: hook & takeaway are inverted (ink bg), middle slides paper.
  const inverted = isHook || isTakeaway;
  const bg = inverted ? brand.ink : brand.paper;
  const fg = inverted ? brand.paper : brand.ink;
  const accent = brand.accent;

  const roleLabel: Record<typeof slide.kind, string> = {
    hook: "Hook",
    point: "Build",
    stat: "Insight",
    quote: "Quote",
    takeaway: "Takeaway",
  };

  const style: React.CSSProperties = {
    backgroundColor: bg,
    color: fg,
    fontFamily: brand.fontBody,
    ...(exportSize
      ? { width: spec.width, height: spec.height }
      : { aspectRatio: spec.ratio, width: "100%" }),
  };

  return (
    <div
      ref={ref}
      className={cn("slide-surface grain relative flex flex-col overflow-hidden", className)}
      style={style}
    >
      {/* Image layer */}
      {slide.imageUrl && !isQuote && !isStat && (
        <div className="absolute inset-0 z-0">
          <img
            src={slide.imageUrl}
            alt=""
            className="h-full w-full object-cover"
            style={{ opacity: inverted ? 0.45 : 0.85, mixBlendMode: inverted ? "screen" : "multiply" }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: inverted
                ? `linear-gradient(180deg, ${bg}cc 0%, ${bg}66 40%, ${bg}f0 100%)`
                : `linear-gradient(180deg, ${bg}80 0%, ${bg}10 40%, ${bg}f5 100%)`,
            }}
          />
        </div>
      )}

      {slide.imageLoading && (
        <div className="absolute inset-0 z-0 flex items-center justify-center" style={{ backgroundColor: bg }}>
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-current border-t-transparent opacity-30" />
        </div>
      )}

      {/* Marigold corner mark */}
      <div
        className="absolute right-[6%] top-[6%] z-10 h-[8%] w-[8%] rounded-full"
        style={{ backgroundColor: accent, opacity: 0.95 }}
      />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-between p-[7%]">
        <div className="flex items-center justify-between gap-[2%]">
          <span
            className="rounded-full border px-[1.6cqw] py-[0.4cqw] font-mono text-[1.3cqw] tracking-[0.22em] uppercase"
            style={{ borderColor: `${fg}40`, color: fg, backgroundColor: `${accent}26` }}
          >
            {roleLabel[slide.kind]}
          </span>
          <span
            className="font-mono text-[1.4cqw] tracking-[0.2em] uppercase"
            style={{ color: fg, opacity: 0.6 }}
          >
            {slide.eyebrow || (isHook ? "Begin" : isTakeaway ? "Save this" : `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`)}
          </span>
        </div>

        <div className="flex flex-col gap-[3%]">
          {isQuote && (
            <span style={{ color: accent, fontFamily: brand.fontDisplay }} className="text-[14cqw] leading-none">"</span>
          )}
          {isStat && (
            <span
              style={{ color: accent, fontFamily: brand.fontDisplay }}
              className="text-[16cqw] font-bold leading-[0.9] tracking-tight"
            >
              {slide.eyebrow || "1 in 3"}
            </span>
          )}
          <h2
            className="text-balance font-bold leading-[1.02] tracking-tight"
            style={{
              fontFamily: brand.fontDisplay,
              fontSize: isHook ? "10cqw" : isStat ? "5cqw" : "7cqw",
              color: fg,
            }}
          >
            {slide.title}
          </h2>
          {slide.body && (
            <p
              className="text-balance leading-[1.4]"
              style={{ fontSize: "3cqw", color: fg, opacity: 0.78, maxWidth: "85%" }}
            >
              {slide.body}
            </p>
          )}
        </div>

        <div className="flex items-end justify-between">
          <div className="flex items-center gap-[1.5%]">
            <div className="h-[0.4cqw] w-[6cqw]" style={{ backgroundColor: accent }} />
            <span className="font-mono text-[1.3cqw] tracking-[0.18em] uppercase" style={{ color: fg, opacity: 0.55 }}>
              {brand.name}
            </span>
          </div>
          <span className="font-mono text-[1.3cqw] tracking-widest" style={{ color: fg, opacity: 0.55 }}>
            {isTakeaway ? "→ Save & share" : `${String(index + 1).padStart(2, "0")}`}
          </span>
        </div>
      </div>
    </div>
  );
});

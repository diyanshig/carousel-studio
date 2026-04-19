import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { useBrandKit } from "@/lib/use-brand-kit";
import type { Slide, Format } from "@/lib/types";
import { FORMATS } from "@/lib/types";
import { SlideCard } from "@/components/SlideCard";
import { BrandKitPanel } from "@/components/BrandKitPanel";
import { generateCarousel, regenerateSlide, generateSlideImage } from "@/server/ai.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Carousel Studio — idea to scroll-stopping post" },
      { name: "description", content: "Type a rough idea, get a polished, ready-to-post Instagram carousel. Brand-kit aware. AI-illustrated. Editable." },
      { property: "og:title", content: "Carousel Studio" },
      { property: "og:description", content: "From a messy idea to a designed, ready-to-post carousel." },
    ],
  }),
  component: Studio,
});

const EXAMPLES = [
  "Carousel for parents about why kids forget what they learn — explain the forgetting curve — end with how spaced repetition fixes it",
  "5 underrated VS Code shortcuts that save senior engineers an hour a day",
  "Why your sourdough is gummy — the 3 fixes pro bakers use",
  "How indie founders find their first 100 users without a marketing budget",
];

const ROLE_LABEL: Record<Slide["kind"], string> = {
  hook: "Hook",
  point: "Build",
  stat: "Insight",
  quote: "Quote",
  takeaway: "Takeaway",
};

function Studio() {
  const { brand, update, hydrated } = useBrandKit();
  const [idea, setIdea] = useState("");
  const [format, setFormat] = useState<Format>("carousel");
  const [slideCount, setSlideCount] = useState(6);
  const [carousel, setCarousel] = useState<{ topic: string; audience: string; slides: Slide[]; format: Format } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [brandOpen, setBrandOpen] = useState(false);

  // When user picks a format, snap slideCount to that format's default.
  const handleFormatChange = useCallback((f: Format) => {
    setFormat(f);
    setSlideCount(FORMATS[f].defaultSlides);
  }, []);

  const exportRefs = useRef<(HTMLDivElement | null)[]>([]);

  const newSlideId = () => Math.random().toString(36).slice(2, 10);

  const generateImagesFor = useCallback(
    async (slides: Slide[], brandSnap: typeof brand, fmt: Format) => {
      // Kick off all images in parallel; update slide-by-slide as they complete.
      slides.forEach((s, i) => {
        if (!s.imagePrompt) return;
        setCarousel((cur) => {
          if (!cur) return cur;
          const next = [...cur.slides];
          next[i] = { ...next[i], imageLoading: true };
          return { ...cur, slides: next };
        });
        generateSlideImage({
          data: { prompt: s.imagePrompt, brand: { accent: brandSnap.accent, paper: brandSnap.paper, ink: brandSnap.ink }, format: fmt },
        })
          .then((res) => {
            setCarousel((cur) => {
              if (!cur) return cur;
              const next = [...cur.slides];
              if (next[i] && next[i].id === s.id) {
                next[i] = { ...next[i], imageUrl: res.url, imageLoading: false };
              }
              return { ...cur, slides: next };
            });
          })
          .catch((e) => {
            console.error("image fail", e);
            setCarousel((cur) => {
              if (!cur) return cur;
              const next = [...cur.slides];
              if (next[i] && next[i].id === s.id) next[i] = { ...next[i], imageLoading: false };
              return { ...cur, slides: next };
            });
          });
      });
    },
    []
  );

  const handleGenerate = useCallback(
    async (overrideIdea?: string) => {
      const ideaText = (overrideIdea ?? idea).trim();
      if (!ideaText) return;
      setError(null);
      setLoading(true);
      setActiveIdx(0);
      try {
        const result = await generateCarousel({
          data: { idea: ideaText, tone: brand.tone, brandName: brand.name, slideCount, format },
        });
        const slides: Slide[] = result.slides.map((s) => ({
          id: newSlideId(),
          kind: s.kind as Slide["kind"],
          eyebrow: s.eyebrow,
          title: s.title,
          body: s.body,
          imagePrompt: s.imagePrompt,
        }));
        setCarousel({ topic: result.topic, audience: result.audience, slides, format });
        // Fire image generation in background
        void generateImagesFor(slides, brand, format);
      } catch (e: any) {
        setError(e?.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [idea, brand, slideCount, format, generateImagesFor]
  );

  const handleRegenSlideText = useCallback(
    async (idx: number) => {
      if (!carousel) return;
      const slide = carousel.slides[idx];
      if (slide.regenLoading) return;
      setCarousel((cur) => {
        if (!cur) return cur;
        const next = [...cur.slides];
        next[idx] = { ...next[idx], regenLoading: true };
        return { ...cur, slides: next };
      });
      try {
        const res = await regenerateSlide({
          data: { idea, tone: brand.tone, kind: slide.kind, context: `${slide.title} — ${slide.body || ""}` },
        });
        setCarousel((cur) => {
          if (!cur) return cur;
          const next = [...cur.slides];
          next[idx] = { ...next[idx], title: res.title, body: res.body, eyebrow: res.eyebrow ?? next[idx].eyebrow, imagePrompt: res.imagePrompt, regenLoading: false };
          return { ...cur, slides: next };
        });
      } catch (e: any) {
        setError(e?.message || "Regeneration failed.");
        setCarousel((cur) => {
          if (!cur) return cur;
          const next = [...cur.slides];
          next[idx] = { ...next[idx], regenLoading: false };
          return { ...cur, slides: next };
        });
      }
    },
    [carousel, idea, brand.tone]
  );

  const handleRegenImage = useCallback(
    async (idx: number) => {
      if (!carousel) return;
      const slide = carousel.slides[idx];
      if (!slide.imagePrompt) return;
      setCarousel((cur) => {
        if (!cur) return cur;
        const next = [...cur.slides];
        next[idx] = { ...next[idx], imageLoading: true };
        return { ...cur, slides: next };
      });
      try {
        const res = await generateSlideImage({
          data: { prompt: slide.imagePrompt + " (variation)", brand: { accent: brand.accent, paper: brand.paper, ink: brand.ink }, format: carousel.format },
        });
        setCarousel((cur) => {
          if (!cur) return cur;
          const next = [...cur.slides];
          next[idx] = { ...next[idx], imageUrl: res.url, imageLoading: false };
          return { ...cur, slides: next };
        });
      } catch (e: any) {
        setError(e?.message || "Image regeneration failed.");
        setCarousel((cur) => {
          if (!cur) return cur;
          const next = [...cur.slides];
          next[idx] = { ...next[idx], imageLoading: false };
          return { ...cur, slides: next };
        });
      }
    },
    [carousel, brand]
  );

  const updateSlide = useCallback((idx: number, patch: Partial<Slide>) => {
    setCarousel((cur) => {
      if (!cur) return cur;
      const next = [...cur.slides];
      next[idx] = { ...next[idx], ...patch };
      return { ...cur, slides: next };
    });
  }, []);

  const handleExport = useCallback(async () => {
    if (!carousel) return;
    setExporting(true);
    try {
      const spec = FORMATS[carousel.format];
      // Lazy-load html-to-image to keep initial bundle small
      const { toPng } = await import("html-to-image");
      for (let i = 0; i < carousel.slides.length; i++) {
        const node = exportRefs.current[i];
        if (!node) continue;
        const dataUrl = await toPng(node, { width: spec.width, height: spec.height, pixelRatio: 1, cacheBust: true });
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `${(carousel.topic || carousel.format).toLowerCase().replace(/\s+/g, "-")}-${carousel.format}-${String(i + 1).padStart(2, "0")}.png`;
        a.click();
        await new Promise((r) => setTimeout(r, 120));
      }
    } catch (e: any) {
      setError(e?.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }, [carousel]);

  const activeSlide = carousel?.slides[activeIdx];

  const fontStack = useMemo(
    () => `family=${encodeURIComponent(brand.fontDisplay)}:wght@400;600;800&family=${encodeURIComponent(brand.fontBody)}:wght@400;500;600`,
    [brand.fontDisplay, brand.fontBody]
  );

  if (!hydrated) return null;

  return (
    <>
      {/* Dynamic font loader for brand kit */}
      <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${fontStack}&display=swap`} />

      <div className="min-h-screen bg-background text-foreground">
        {/* Header */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
                <span className="font-display text-base font-bold">C</span>
              </div>
              <div className="flex items-baseline gap-2">
                <h1 className="font-display text-lg font-bold">Carousel Studio</h1>
                <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:inline">
                  Idea → ready-to-post
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setBrandOpen((v) => !v)}
                className="rounded-md border border-border bg-card px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] hover:bg-muted"
              >
                {brandOpen ? "Hide" : "Brand kit"}
              </button>
              {carousel && (
                <button
                  onClick={handleExport}
                  disabled={exporting}
                  className="rounded-md bg-foreground px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-background transition hover:opacity-90 disabled:opacity-50"
                >
                  {exporting ? "Exporting…" : carousel.slides.length === 1 ? "Export PNG" : "Export PNGs"}
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[360px_1fr]">
          {/* LEFT — input + brand kit */}
          <aside className="space-y-6">
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  Your idea
                </h2>
                <span className="font-mono text-[10px] text-muted-foreground">{idea.length}/2000</span>
              </div>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value.slice(0, 2000))}
                placeholder="Carousel for parents about why kids forget what they learn — explain the forgetting curve — end with how spaced repetition fixes it"
                rows={6}
                className="w-full resize-none rounded-lg border border-border bg-card p-4 font-display text-base leading-snug placeholder:font-sans placeholder:text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />

              {/* Format switcher */}
              <div className="mt-3">
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Format
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-card p-1">
                  {(Object.values(FORMATS)).map((f) => {
                    const active = format === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => handleFormatChange(f.id)}
                        title={f.description}
                        className={`flex flex-col items-center justify-center gap-1 rounded-md py-2 transition ${
                          active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <FormatIcon id={f.id} active={active} />
                        <span className="font-mono text-[9px] uppercase tracking-[0.15em]">{f.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                  {FORMATS[format].description} · {FORMATS[format].width}×{FORMATS[format].height}
                </p>
              </div>

              {format === "carousel" && (
                <div className="mt-3 flex items-center gap-3">
                  <label className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    Slides
                  </label>
                  <input
                    type="range"
                    min={FORMATS.carousel.minSlides}
                    max={FORMATS.carousel.maxSlides}
                    value={slideCount}
                    onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="flex-1 accent-foreground"
                  />
                  <span className="font-display text-lg font-bold w-6 text-right">{slideCount}</span>
                </div>
              )}

              <button
                onClick={() => handleGenerate()}
                disabled={loading || !idea.trim()}
                className="mt-4 w-full rounded-lg bg-foreground px-4 py-3.5 font-display text-base font-semibold text-background transition hover:opacity-90 disabled:opacity-40"
              >
                {loading ? "Designing…" : carousel ? `Regenerate ${FORMATS[format].label.toLowerCase()}` : `Generate ${FORMATS[format].label.toLowerCase()}`}
              </button>

              {error && (
                <p className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 p-2 font-mono text-[11px] text-destructive">
                  {error}
                </p>
              )}
            </section>

            <section>
              <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                Try one
              </h3>
              <div className="space-y-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => { setIdea(ex); void handleGenerate(ex); }}
                    className="block w-full rounded-md border border-border bg-card p-3 text-left text-xs leading-snug text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </section>

            {brandOpen && (
              <section className="rounded-lg border border-border bg-card p-5">
                <h3 className="mb-4 font-display text-base font-bold">Brand kit</h3>
                <BrandKitPanel brand={brand} onChange={update} />
              </section>
            )}
          </aside>

          {/* RIGHT — canvas */}
          <main className="min-w-0">
            {!carousel && !loading && <EmptyState />}
            {loading && <LoadingState count={slideCount} />}

            {carousel && (
              <div className="space-y-6">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                      {carousel.audience}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold">{carousel.topic}</h2>
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    {carousel.slides.length === 1 ? "1 slide" : `${carousel.slides.length} slides`} · {FORMATS[carousel.format].ratio.replace(/\s/g, "")}
                  </p>
                </div>

                {/* Narrative arc strip */}
                {carousel.slides.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {carousel.slides.map((s, i) => {
                      const active = i === activeIdx;
                      return (
                        <button
                          key={s.id}
                          onClick={() => setActiveIdx(i)}
                          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 transition ${
                            active
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                          }`}
                        >
                          <span className="font-mono text-[9px] tabular-nums opacity-70">{String(i + 1).padStart(2, "0")}</span>
                          <span className="font-mono text-[9px] uppercase tracking-[0.18em]">{ROLE_LABEL[s.kind]}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Active slide — large preview */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
                  <div
                    className="relative mx-auto w-full overflow-hidden rounded-2xl shadow-editorial"
                    style={{
                      containerType: "inline-size",
                      maxWidth: carousel.format === "story" ? "min(100%, 420px)" : "100%",
                    }}
                  >
                    {activeSlide && (
                      <SlideCard
                        slide={activeSlide}
                        brand={brand}
                        index={activeIdx}
                        total={carousel.slides.length}
                        format={carousel.format}
                      />
                    )}
                    {activeSlide?.regenLoading && (
                      <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                        <div className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-background">
                          <span className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
                          Rewriting slide…
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Edit panel */}
                  {activeSlide && (
                    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="mb-1 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                            Slide role
                          </label>
                          <p className="font-display text-sm capitalize">
                            {ROLE_LABEL[activeSlide.kind]}
                            <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                              {activeIdx + 1} / {carousel.slides.length}
                            </span>
                          </p>
                        </div>
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em]"
                          style={{ backgroundColor: brand.accent + "33", color: brand.ink }}
                        >
                          {ROLE_LABEL[activeSlide.kind]}
                        </span>
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                          Eyebrow
                        </label>
                        <input
                          value={activeSlide.eyebrow ?? ""}
                          onChange={(e) => updateSlide(activeIdx, { eyebrow: e.target.value })}
                          className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
                          placeholder="optional"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                          Title
                        </label>
                        <textarea
                          value={activeSlide.title}
                          onChange={(e) => updateSlide(activeIdx, { title: e.target.value })}
                          rows={2}
                          className="w-full resize-none rounded-md border border-border bg-background px-2 py-1.5 font-display text-sm leading-snug"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                          Body
                        </label>
                        <textarea
                          value={activeSlide.body ?? ""}
                          onChange={(e) => updateSlide(activeIdx, { body: e.target.value })}
                          rows={3}
                          className="w-full resize-none rounded-md border border-border bg-background px-2 py-1.5 text-xs leading-snug"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleRegenSlideText(activeIdx)}
                          disabled={activeSlide.regenLoading}
                          className="flex items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2 py-2 font-mono text-[10px] uppercase tracking-[0.15em] hover:bg-muted disabled:opacity-40"
                        >
                          {activeSlide.regenLoading ? (
                            <><span className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" /> Writing…</>
                          ) : (
                            <>↻ Copy</>
                          )}
                        </button>
                        <button
                          onClick={() => handleRegenImage(activeIdx)}
                          disabled={activeSlide.imageLoading}
                          className="flex items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2 py-2 font-mono text-[10px] uppercase tracking-[0.15em] hover:bg-muted disabled:opacity-40"
                        >
                          {activeSlide.imageLoading ? (
                            <><span className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" /> Sketching…</>
                          ) : (
                            <>↻ Image</>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Thumbnail strip — only meaningful for multi-slide carousels */}
                {carousel.slides.length > 1 && (
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                    {carousel.slides.map((s, i) => (
                      <div
                        key={s.id}
                        className={`group relative overflow-hidden rounded-md border-2 transition ${
                          i === activeIdx ? "border-foreground shadow-soft" : "border-transparent hover:border-foreground/30"
                        }`}
                        style={{ containerType: "inline-size" }}
                      >
                        <button
                          onClick={() => setActiveIdx(i)}
                          className="block w-full text-left"
                          aria-label={`Open slide ${i + 1}`}
                        >
                          <SlideCard slide={s} brand={brand} index={i} total={carousel.slides.length} format={carousel.format} />
                        </button>
                        <span className="pointer-events-none absolute left-1 top-1 rounded bg-background/80 px-1 font-mono text-[9px]">
                          {i + 1}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); setActiveIdx(i); void handleRegenSlideText(i); }}
                          disabled={s.regenLoading}
                          title="Regenerate this slide"
                          className="absolute right-1 top-1 z-10 rounded bg-background/85 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider opacity-0 transition group-hover:opacity-100 hover:bg-foreground hover:text-background disabled:opacity-100"
                        >
                          {s.regenLoading ? (
                            <span className="inline-block h-2.5 w-2.5 animate-spin rounded-full border border-current border-t-transparent align-middle" />
                          ) : (
                            "↻"
                          )}
                        </button>
                        {s.regenLoading && (
                          <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-background/55 backdrop-blur-[2px]">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>

        {/* Hidden export-size renders */}
        {carousel && (
          <div className="pointer-events-none fixed -left-[10000px] top-0">
            {carousel.slides.map((s, i) => (
              <SlideCard
                key={`export-${s.id}`}
                ref={(el) => { exportRefs.current[i] = el; }}
                slide={s}
                brand={brand}
                index={i}
                total={carousel.slides.length}
                exportSize
                format={carousel.format}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function FormatIcon({ id, active }: { id: Format; active: boolean }) {
  const stroke = active ? "currentColor" : "currentColor";
  if (id === "post") {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={stroke} strokeWidth="1.5">
        <rect x="3" y="3" width="14" height="14" rx="1.5" />
      </svg>
    );
  }
  if (id === "story") {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={stroke} strokeWidth="1.5">
        <rect x="5.5" y="2" width="9" height="16" rx="1.5" />
      </svg>
    );
  }
  return (
    <svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke={stroke} strokeWidth="1.5">
      <rect x="2" y="4.5" width="9" height="11" rx="1.2" opacity="0.55" />
      <rect x="8.5" y="3" width="11" height="14" rx="1.5" fill={active ? "currentColor" : "transparent"} />
    </svg>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 p-12 text-center">
      <div className="mb-6 flex gap-2">
        <div className="h-20 w-20 rotate-[-6deg] rounded-lg bg-foreground" />
        <div className="h-20 w-20 rounded-lg" style={{ backgroundColor: "var(--marigold)" }} />
        <div className="h-20 w-20 rotate-[6deg] rounded-lg border-2 border-foreground bg-background" />
      </div>
      <h2 className="max-w-md text-balance font-display text-3xl font-bold leading-tight">
        Type a rough idea. Get a carousel that stops the scroll.
      </h2>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        Hook on slide one, payoff on the last. Illustrated, on-brand, editable. Export to PNG when you're happy.
      </p>
    </div>
  );
}

function LoadingState({ count }: { count: number }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-2 w-2 animate-pulse rounded-full bg-foreground" />
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Writing your hook, building the arc, sketching slides…
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="aspect-square animate-pulse rounded-md bg-muted"
            style={{ animationDelay: `${i * 80}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

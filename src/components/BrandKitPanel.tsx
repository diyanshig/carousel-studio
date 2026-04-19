import type { BrandKit } from "@/lib/types";
import { FONT_OPTIONS } from "@/lib/types";

interface Props {
  brand: BrandKit;
  onChange: (patch: Partial<BrandKit>) => void;
}

const SWATCHES: Array<Pick<BrandKit, "paper" | "ink" | "accent"> & { name: string }> = [
  { name: "Editorial", paper: "#f6f1e7", ink: "#1a1410", accent: "#e8a838" },
  { name: "Studio", paper: "#f2f2ef", ink: "#0d0d0d", accent: "#ff5a36" },
  { name: "Forest", paper: "#eef0e8", ink: "#1a2620", accent: "#7ba05b" },
  { name: "Indigo", paper: "#eceaf5", ink: "#1a1a3a", accent: "#f7b32b" },
  { name: "Berry", paper: "#fbeef0", ink: "#2a0e1a", accent: "#d63384" },
  { name: "Slate", paper: "#e9ecef", ink: "#0f1419", accent: "#06b6d4" },
];

const TONES: Array<BrandKit["tone"]> = ["warm", "punchy", "calm", "playful", "authoritative"];

export function BrandKitPanel({ brand, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          Brand name
        </label>
        <input
          value={brand.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-full rounded-md border border-border bg-card px-3 py-2 font-display text-lg focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div>
        <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          Palette
        </label>
        <div className="grid grid-cols-3 gap-2">
          {SWATCHES.map((s) => {
            const active = s.paper === brand.paper && s.ink === brand.ink && s.accent === brand.accent;
            return (
              <button
                key={s.name}
                onClick={() => onChange({ paper: s.paper, ink: s.ink, accent: s.accent })}
                className={`group relative aspect-[4/3] overflow-hidden rounded-md border-2 transition ${
                  active ? "border-foreground" : "border-transparent hover:border-border"
                }`}
                style={{ backgroundColor: s.paper }}
                title={s.name}
              >
                <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ backgroundColor: s.ink }} />
                <div className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full" style={{ backgroundColor: s.accent }} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {(["paper", "ink", "accent"] as const).map((k) => (
          <div key={k}>
            <label className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
              {k}
            </label>
            <div className="flex items-center gap-2 rounded-md border border-border bg-card p-1.5">
              <input
                type="color"
                value={brand[k]}
                onChange={(e) => onChange({ [k]: e.target.value } as any)}
                className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent"
              />
              <span className="font-mono text-[10px] uppercase">{brand[k]}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Display font
          </label>
          <select
            value={brand.fontDisplay}
            onChange={(e) => onChange({ fontDisplay: e.target.value })}
            className="w-full rounded-md border border-border bg-card px-2 py-2 text-sm"
          >
            {FONT_OPTIONS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Body font
          </label>
          <select
            value={brand.fontBody}
            onChange={(e) => onChange({ fontBody: e.target.value })}
            className="w-full rounded-md border border-border bg-card px-2 py-2 text-sm"
          >
            {FONT_OPTIONS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          Tone of voice
        </label>
        <div className="flex flex-wrap gap-1.5">
          {TONES.map((t) => (
            <button
              key={t}
              onClick={() => onChange({ tone: t })}
              className={`rounded-full border px-3 py-1 text-xs capitalize transition ${
                brand.tone === t
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card hover:border-foreground/50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

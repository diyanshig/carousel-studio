export type SlideKind = "hook" | "point" | "stat" | "quote" | "takeaway";

export type Format = "post" | "story" | "carousel";

export interface FormatSpec {
  id: Format;
  label: string;
  ratio: "1 / 1" | "9 / 16";
  width: number;
  height: number;
  defaultSlides: number;
  minSlides: number;
  maxSlides: number;
  description: string;
}

export const FORMATS: Record<Format, FormatSpec> = {
  post: {
    id: "post",
    label: "Post",
    ratio: "1 / 1",
    width: 1080,
    height: 1080,
    defaultSlides: 1,
    minSlides: 1,
    maxSlides: 1,
    description: "Single 1:1 Instagram post",
  },
  story: {
    id: "story",
    label: "Story",
    ratio: "9 / 16",
    width: 1080,
    height: 1920,
    defaultSlides: 1,
    minSlides: 1,
    maxSlides: 1,
    description: "Vertical 9:16 story",
  },
  carousel: {
    id: "carousel",
    label: "Carousel",
    ratio: "1 / 1",
    width: 1080,
    height: 1080,
    defaultSlides: 6,
    minSlides: 4,
    maxSlides: 8,
    description: "Multi-slide 1:1 carousel",
  },
};

export interface Slide {
  id: string;
  kind: SlideKind;
  eyebrow?: string;
  title: string;
  body?: string;
  imagePrompt?: string;
  imageUrl?: string;
  imageLoading?: boolean;
  regenLoading?: boolean;
}

export interface Carousel {
  idea: string;
  topic: string;
  audience: string;
  slides: Slide[];
}

export interface BrandKit {
  name: string;
  primary: string; // hex
  accent: string;
  paper: string;
  ink: string;
  fontDisplay: string;
  fontBody: string;
  tone: "warm" | "punchy" | "calm" | "playful" | "authoritative";
}

export const DEFAULT_BRAND: BrandKit = {
  name: "My Brand",
  primary: "#1a1410",
  accent: "#e8a838",
  paper: "#f6f1e7",
  ink: "#1a1410",
  fontDisplay: "Fraunces",
  fontBody: "Inter Tight",
  tone: "warm",
};

export const FONT_OPTIONS = [
  "Fraunces",
  "Playfair Display",
  "DM Serif Display",
  "Inter Tight",
  "Space Grotesk",
  "Archivo",
  "Bricolage Grotesque",
] as const;

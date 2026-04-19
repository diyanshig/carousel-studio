import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { GoogleGenerativeAI } from "@google/generative-ai";


const generateInput = z.object({
  idea: z.string().min(3).max(2000),
  tone: z.string().min(1).max(40),
  brandName: z.string().max(80).optional(),
  slideCount: z.number().int().min(1).max(8).default(6),
  format: z.enum(["post", "story", "carousel"]).default("carousel"),
});

const slideInput = z.object({
  idea: z.string().min(3).max(2000),
  tone: z.string().min(1).max(40),
  kind: z.enum(["hook", "point", "stat", "quote", "takeaway"]),
  context: z.string().max(2000).optional(),
});

const imageInput = z.object({
  prompt: z.string().min(3).max(2000),
  brand: z.object({
    accent: z.string(),
    paper: z.string(),
    ink: z.string(),
  }),
  format: z.enum(["post", "story", "carousel"]).default("carousel"),
});


export const generateCarousel = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => generateInput.parse(input))
  .handler(async ({ data }) => {
    console.log("Gemini API Key:", process.env.GEMINI_API_KEY ? "Loaded" : "Missing")
    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing");
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
      });

      // ✅ SIMPLE & STABLE CALL
      const result = await model.generateContent(`
Create exactly ${data.slideCount} Instagram carousel slides.

Topic: ${data.idea}
Tone: ${data.tone}
Brand: ${data.brandName || "None"}

Rules:
- One slide per line
- No numbering
- No emojis
- No extra explanation
- Each line should be short and punchy
`);

      const text = result.response.text();

      if (!text) {
        throw new Error("No text received");
      }

      const lines = text
        .split("\n")
        .map((l: string) => l.trim())
        .filter((l: string) => l.length > 0)
        .slice(0, data.slideCount);

      if (!lines.length) {
        return {
          topic: data.idea,
          audience: "General",
          slides: [],
        };
      }

      return {
        topic: data.idea,
        audience: "General",
        slides: lines.map((line: string, i: number) => ({
          kind:
            i === 0
              ? "hook"
              : i === lines.length - 1
              ? "takeaway"
              : "point",
          title: line,
          body: "",
          imagePrompt: line,
        })),
      };
    } catch (err: any) {
      console.error("Gemini Error:", err?.message || err);

      return {
        topic: data.idea,
        audience: "General",
        slides: [
          {
            kind: "hook",
            title: "Something went wrong. Try again.",
            body: "",
            imagePrompt: "error",
          },
        ],
      };
    }
  });


export const regenerateSlide = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => slideInput.parse(input))
  .handler(async ({ data }) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing");
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
      });

      const result = await model.generateContent(`
Write ONE ${data.kind} slide.

Topic: ${data.idea}
Tone: ${data.tone}

Rules:
- One short sentence
- No emojis
- No numbering
`);

      const text = result.response.text();
      const line = text?.trim() || "New slide";

      return {
        title: line,
        body: "",
        imagePrompt: line,
      };
    } catch (err: any) {
      console.error("Slide Error:", err?.message || err);

      return {
        title: "Could not generate slide",
        body: "",
        imagePrompt: "error",
      };
    }
  });

export const generateSlideImage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => imageInput.parse(input))
  .handler(async ({ data }) => {
    return {
      url: `https://source.unsplash.com/400x400/?${encodeURIComponent(
        data.prompt || "education"
      )}`,
    };
  });
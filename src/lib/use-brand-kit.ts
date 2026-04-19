import { useEffect, useState, useCallback } from "react";
import { DEFAULT_BRAND, type BrandKit } from "./types";

const KEY = "carousel-studio:brand";

export function useBrandKit() {
  const [brand, setBrand] = useState<BrandKit>(DEFAULT_BRAND);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setBrand({ ...DEFAULT_BRAND, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  const update = useCallback((patch: Partial<BrandKit>) => {
    setBrand((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  return { brand, update, hydrated };
}

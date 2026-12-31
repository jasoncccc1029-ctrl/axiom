"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

type VisionHealth = { ok: boolean; provider: string };

/** True only when a real image-recognition provider is available. The mock provider returns placeholder text. */
export function useVisionAvailable(): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    apiGet<VisionHealth>("/api/vision/health", { freshMs: 60_000 })
      .then((health) => {
        if (active) setAvailable(Boolean(health.ok) && health.provider !== "mock");
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return available;
}

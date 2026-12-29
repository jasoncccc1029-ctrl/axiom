"use client";

import { useEffect, type ReactNode } from "react";

export function GlassRoot({
  children,
  atmosphere = true,
}: {
  children: ReactNode;
  atmosphere?: boolean;
}) {
  useEffect(() => {
    document.documentElement.classList.toggle("axiom-flow", atmosphere);
    return () => document.documentElement.classList.remove("axiom-flow");
  }, [atmosphere]);

  useEffect(() => {
    if (!atmosphere) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = (event.clientX / Math.max(window.innerWidth, 1)) * 100;
        const y = (event.clientY / Math.max(window.innerHeight, 1)) * 100;
        root.style.setProperty("--gx", `${x.toFixed(0)}%`);
        root.style.setProperty("--gy", `${y.toFixed(0)}%`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [atmosphere]);

  return (
    <>
      {atmosphere ? <div className="glass-atmosphere" aria-hidden /> : null}
      <div className="relative z-[1] min-h-dvh">{children}</div>
    </>
  );
}

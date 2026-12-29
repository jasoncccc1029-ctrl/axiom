"use client";

import { useEffect, useRef } from "react";

const LETTERS = ["A", "X", "I", "O", "M"] as const;

export function LandingWordmark() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const letters = [...root.querySelectorAll<HTMLElement>("[data-letter]")];

    const reset = () => {
      for (const letter of letters) letter.style.transform = "";
    };

    const onMove = (event: PointerEvent) => {
      if (reduce) return;
      for (const letter of letters) {
        const box = letter.getBoundingClientRect();
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const dist = Math.hypot(dx, dy);
        const influence = Math.max(0, 1 - dist / 320);
        const lift = influence * 36;
        const rot = (dx / 320) * influence * 10;
        const scale = 1 + influence * 0.08;
        letter.style.transform = `translate3d(0, ${-lift}px, 0) rotate(${rot}deg) scale(${scale})`;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        root.classList.toggle(
          "is-inview",
          entries.some((entry) => entry.isIntersecting)
        );
      },
      { threshold: 0.28 }
    );
    observer.observe(root);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", reset);

    return () => {
      observer.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", reset);
    };
  }, []);

  return (
    <div ref={ref} className="lift-wordmark" aria-hidden>
      {LETTERS.map((letter, index) => (
        <span key={letter} data-letter={index} className={`lift-letter lift-letter-${index}`}>
          {letter}
        </span>
      ))}
    </div>
  );
}

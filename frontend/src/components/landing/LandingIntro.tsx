"use client";

import { useEffect, useRef, useState } from "react";
import { AxiomMark } from "@/components/brand/AxiomMark";

function playClack(ctx: AudioContext, strong = false) {
  if (ctx.state !== "running") return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(strong ? 260 : 196, now);
    osc.frequency.exponentialRampToValueAtTime(strong ? 72 : 88, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(strong ? 0.16 : 0.08, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Closed or interrupted contexts should not break the intro.
  }
}

export function LandingIntro({
  onZoom,
  onDone,
}: {
  onZoom: () => void;
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<"hold" | "icon" | "title" | "zoom">("hold");
  const audioRef = useRef<AudioContext | null>(null);
  const skipRef = useRef(false);
  const zoomedRef = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      onDone();
      return;
    }

    document.documentElement.classList.add("lift-intro-lock");
    const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) audioRef.current = new AudioCtx();

    const unlock = () => {
      const ctx = audioRef.current;
      if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => {});
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);

    const timers: number[] = [];
    const wait = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    const finishZoom = () => {
      if (zoomedRef.current) return;
      zoomedRef.current = true;
      setPhase("zoom");
      onZoom();
      wait(920, () => {
        document.documentElement.classList.remove("lift-intro-lock");
        onDone();
      });
    };

    wait(160, () => {
      if (skipRef.current) return;
      setPhase("icon");
      const ctx = audioRef.current;
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().then(() => playClack(ctx, true)).catch(() => {});
      } else if (ctx) {
        playClack(ctx, true);
      }
    });

    wait(560, () => {
      if (skipRef.current) return;
      setPhase("title");
      const ctx = audioRef.current;
      if (ctx && ctx.state === "running") playClack(ctx);
    });

    wait(2140, finishZoom);

    const onSkip = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        skipRef.current = true;
        finishZoom();
      }
    };
    window.addEventListener("keydown", onSkip);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("keydown", onSkip);
      document.documentElement.classList.remove("lift-intro-lock");
      const ctx = audioRef.current;
      audioRef.current = null;
      if (ctx && ctx.state === "running") void ctx.suspend().catch(() => {});
    };
  }, [onDone, onZoom]);

  return (
    <div
      className={`lift-intro${phase === "icon" || phase === "title" || phase === "zoom" ? " is-icon" : ""}${phase === "title" || phase === "zoom" ? " is-title" : ""}${phase === "zoom" ? " is-zoom" : ""}`}
      role="presentation"
      onClick={() => {
        skipRef.current = true;
        if (!zoomedRef.current) {
          zoomedRef.current = true;
          setPhase("zoom");
          onZoom();
          window.setTimeout(() => {
            document.documentElement.classList.remove("lift-intro-lock");
            onDone();
          }, 920);
        }
      }}
    >
      <svg className="lift-intro-curves" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path d="M-80 210 C 180 40, 420 20, 620 120" />
        <path d="M-40 280 C 220 90, 470 70, 700 180" />
        <path d="M980 760 C 1120 690, 1280 700, 1500 820" />
        <path d="M1040 820 C 1180 740, 1320 760, 1520 880" />
        <path d="M1180 640 C 1280 700, 1360 790, 1410 900" />
      </svg>
      <div className="lift-intro-stage">
        <span className="lift-intro-mark-wrap">
          <AxiomMark size={92} className="lift-intro-mark rounded-[24px]" />
          <span className="lift-intro-sheen" aria-hidden />
        </span>
        <div className="lift-intro-lockup">
          <span className="lift-intro-rule" aria-hidden />
          <p>AXIOM COMMUNITY</p>
          <span className="lift-intro-rule" aria-hidden />
        </div>
      </div>
    </div>
  );
}

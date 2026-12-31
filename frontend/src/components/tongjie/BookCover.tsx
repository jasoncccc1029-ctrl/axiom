"use client";

import { useId, useState } from "react";

const FACES: Record<string, { bg: string; fg: string; accent: string; pattern: "lines" | "grid" | "waves" | "dots" | "nodes" }> = {
  ink: { bg: "#241c16", fg: "#f6f0e6", accent: "#e2c9a4", pattern: "lines" },
  wine: { bg: "#6d2433", fg: "#fff5f3", accent: "#f3c4bc", pattern: "dots" },
  paper: { bg: "#efe4d2", fg: "#2c241c", accent: "#8d704c", pattern: "lines" },
  night: { bg: "#151a22", fg: "#f4f6fa", accent: "#c5d0e2", pattern: "grid" },
  sea: { bg: "#16344f", fg: "#f3f8fc", accent: "#a9cce8", pattern: "waves" },
  moss: { bg: "#1d3b32", fg: "#f3f8f4", accent: "#b7dcc8", pattern: "nodes" },
  gold: { bg: "#3c3222", fg: "#fbf6ea", accent: "#e4c98d", pattern: "grid" },
  clay: { bg: "#8a4b2a", fg: "#fff8f1", accent: "#f0d0ae", pattern: "dots" },
  pine: { bg: "#1c5844", fg: "#f3fff8", accent: "#b5e4cb", pattern: "nodes" },
};

export function BookCover({
  title,
  publisher,
  subject,
  palette,
  cover,
  className = "",
}: {
  title: string;
  publisher?: string;
  subject?: string;
  palette?: string;
  cover?: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const face = FACES[palette || ""] ?? FACES.ink;
  const patternId = useId().replace(/:/g, "");
  if (cover && !broken) {
    return (
      <div className={`tj-book-cover relative aspect-[3/4] h-auto min-h-0 shrink-0 self-start overflow-hidden rounded-[4px] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.22)] ring-1 ring-black/10 dark:bg-neutral-900 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          alt={`${title} 封面`}
          width={240}
          height={320}
          decoding="async"
          draggable={false}
          onError={() => setBroken(true)}
          className="block h-full w-full object-contain"
        />
        <span className="pointer-events-none absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-black/30 to-transparent" />
      </div>
    );
  }
  return (
    <div
      className={`tj-book-cover relative aspect-[3/4] h-auto min-h-0 shrink-0 self-start overflow-hidden rounded-[3px] shadow-[6px_10px_24px_rgba(0,0,0,0.18)] ${className}`}
      style={{ background: face.bg, color: face.fg }}
    >
      <span className="absolute inset-y-0 left-0 w-[7%] bg-black/25" />
      <span
        className="absolute inset-y-0 left-[7%] w-px"
        style={{ background: face.accent, opacity: 0.7 }}
      />
      <Pattern kind={face.pattern} color={face.accent} id={patternId} />
      <div className="relative flex h-full flex-col px-[14%] py-[12%]">
        <p className="text-[10px]" style={{ color: face.accent }}>
          {subject || "學測"}
        </p>
        <p className="mt-3 text-[15px] font-semibold leading-snug">{title}</p>
        <p className="mt-auto text-[10px]" style={{ color: face.accent }}>
          {publisher || "同學書單"}
        </p>
      </div>
    </div>
  );
}

function Pattern({ kind, color, id }: { kind: string; color: string; id: string }) {
  if (kind === "grid") {
    return (
      <svg className="absolute inset-0 h-full w-full opacity-30" aria-hidden>
        <defs>
          <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
            <path d="M14 0H0V14" fill="none" stroke={color} strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    );
  }
  if (kind === "waves") {
    return (
      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 100 140" aria-hidden>
        <path d="M0 90c20-12 30 12 50 0s30-12 50 0v50H0z" fill={color} opacity="0.35" />
        <path d="M0 108c18-8 32 8 50 0s32-8 50 0v32H0z" fill={color} opacity="0.5" />
      </svg>
    );
  }
  if (kind === "dots") {
    return (
      <svg className="absolute inset-0 h-full w-full opacity-40" aria-hidden>
        <defs>
          <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill={color} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    );
  }
  if (kind === "nodes") {
    return (
      <svg className="absolute inset-0 h-full w-full opacity-50" viewBox="0 0 100 140" aria-hidden>
        <g fill="none" stroke={color} strokeWidth="0.8">
          <path d="M18 40h28M46 40v24M46 64h30M20 96h40" />
        </g>
        <g fill={color}>
          <circle cx="18" cy="40" r="1.6" />
          <circle cx="46" cy="40" r="1.6" />
          <circle cx="46" cy="64" r="1.6" />
          <circle cx="76" cy="64" r="1.6" />
          <circle cx="60" cy="96" r="1.6" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="absolute inset-0 h-full w-full opacity-30" viewBox="0 0 100 140" aria-hidden>
      <g fill="none" stroke={color} strokeWidth="0.7">
        <path d="M18 36h54M18 48h40M18 60h48" />
      </g>
    </svg>
  );
}

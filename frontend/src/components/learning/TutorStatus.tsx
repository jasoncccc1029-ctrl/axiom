"use client";

import { cn } from "@/lib/utils";

export type TutorPhase = "understanding" | "thinking" | "teaching" | "evaluating";

const COPY: Record<TutorPhase, { title: string; detail: string }> = {
  understanding: {
    title: "Understanding",
    detail: "正在理解你的學習狀況",
  },
  thinking: {
    title: "Thinking",
    detail: "正在分析問題",
  },
  teaching: {
    title: "Teaching",
    detail: "正在組織教學內容",
  },
  evaluating: {
    title: "Evaluating",
    detail: "正在評估你的回答",
  },
};

export function resolveTutorPhase(flags: {
  analyzing: boolean;
  practiceLoading: boolean;
  sending: boolean;
  practiceSubmitting: boolean;
  recordingId: string | null;
}): TutorPhase | null {
  if (flags.analyzing || flags.practiceLoading) return "understanding";
  if (flags.practiceSubmitting || flags.recordingId) return "evaluating";
  if (flags.sending) return "thinking";
  return null;
}

export function TutorStatus({ phase }: { phase: TutorPhase | null }) {
  if (!phase) return null;
  const copy = COPY[phase];
  return (
    <div
      className="mx-auto mt-6 flex max-w-3xl items-center gap-3 px-1"
      aria-live="polite"
      aria-label={copy.detail}
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-accent-400/20 animate-pulseSoft" />
        <span className="relative h-2 w-2 rounded-full bg-accent-400" />
      </span>
      <div>
        <p className="text-[12px] font-medium text-accent-600 dark:text-accent-300">
          {copy.title}
        </p>
        <p className={cn("text-[13px] text-ink-500 dark:text-ink-400")}>{copy.detail}</p>
      </div>
    </div>
  );
}

"use client";

import type { AgentRunResponse, LearningTrace as LearningTraceData } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ToolTrace } from "./ToolTrace";
import { LearningTraceView } from "./LearningTrace";
import { RichMessage } from "./RichMessage";
import { AxiomMark } from "@/components/brand/AxiomMark";

export type ChatItem = {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageName?: string;
  imagePreviewUrl?: string;
  model?: string;
  provider?: string;
  trace?: AgentRunResponse;
  outcomeRecorded?: boolean;
  fading?: boolean;
};

function masteryDeltaLabel(trace: LearningTraceData | undefined): string | null {
  if (!trace?.mastery_update && !trace?.mastery_updated) return null;
  const before = Number(
    trace.mastery_before?.topic ?? trace.mastery_update?.before ?? NaN
  );
  const after = Number(
    trace.mastery_after?.topic ?? trace.mastery_update?.after ?? NaN
  );
  if (Number.isNaN(before) || Number.isNaN(after)) return "已寫入掌握度";
  return `掌握度 ${Math.round(before * 100)}% → ${Math.round(after * 100)}%`;
}

function OutcomeChip({
  turn,
  allowMark,
}: {
  turn: ChatItem;
  allowMark: boolean;
}) {
  if (turn.role !== "assistant" || !turn.trace) return null;
  const lt = turn.trace.learning_trace as LearningTraceData | undefined;
  const autoRecorded = Boolean(lt?.mastery_update || lt?.mastery_updated);
  const delta = masteryDeltaLabel(lt);

  if (turn.outcomeRecorded || autoRecorded) {
    return (
      <p className="text-xs text-accent-800 dark:text-accent-300">
        {turn.outcomeRecorded ? "已手動記錄" : "已自動記錄"}
        {delta ? ` · ${delta}` : ""}
      </p>
    );
  }

  const tip = (lt?.outcome_student_message || "").trim();
  // Meta / 出題回合：後端會給空字串或溫和提示，不要再疊「未寫入掌握度」恐嚇文案
  if (tip && !/標示正確或錯誤|標記對錯/.test(tip)) {
    return <p className="text-xs text-ink-500">{tip}</p>;
  }

  if (!allowMark) {
    return null;
  }

  if (tip) {
    return <p className="text-xs text-amber-800 dark:text-amber-200">{tip}</p>;
  }

  if (turn.trace.session_id) {
    return (
      <p className="text-xs text-amber-800 dark:text-amber-200">請標記對錯，Axiom 才會更新你的學習狀態</p>
    );
  }

  return null;
}

export function Chat({
  turns,
  onRecordOutcome,
  recordingId,
  allowOutcomeMark = false,
}: {
  turns: ChatItem[];
  onRecordOutcome?: (turn: ChatItem, correct: boolean) => void;
  recordingId?: string | null;
  allowOutcomeMark?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-[48rem] space-y-6 md:space-y-8">
      {turns.map((turn) => {
        const needsMark =
          Boolean(onRecordOutcome) &&
          allowOutcomeMark &&
          !turn.outcomeRecorded &&
          Boolean(turn.trace?.session_id) &&
          !turn.trace?.learning_trace?.mastery_update &&
          !turn.trace?.learning_trace?.mastery_updated;
        const isUser = turn.role === "user";

        return (
          <article
            key={turn.id}
            className={cn(
              "flex gap-3 md:gap-4",
              turn.fading ? "animate-fadeOut pointer-events-none" : "animate-fadeUp",
              isUser ? "justify-end" : "justify-start"
            )}
          >
            {!isUser ? (
              <div className="mt-1 shrink-0">
                <AxiomMark size={28} />
              </div>
            ) : null}

            <div
              className={cn(
                "min-w-0",
                isUser ? "max-w-[85%] sm:max-w-[75%]" : "flex-1"
              )}
            >
              <div
                className={cn(
                  "text-[15px] leading-7 text-ink-800 dark:text-ink-100",
                  isUser
                    ? "rounded-card rounded-br-[6px] bg-ink-950 px-4 py-3 text-white dark:bg-white dark:text-ink-950"
                    : "w-full"
                )}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap text-left">{turn.content}</p>
                ) : (
                  <RichMessage content={turn.content} />
                )}
                {turn.imagePreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={turn.imagePreviewUrl}
                    alt=""
                    className="mt-3 max-h-52 rounded-xl border border-white/20 object-contain"
                  />
                ) : null}
              </div>

              {!isUser && (turn.provider || turn.model) ? (
                <p className="mt-1.5 text-[11px] text-ink-400">
                  {[turn.provider, turn.model].filter(Boolean).join(" · ")}
                </p>
              ) : null}

              {turn.trace ? (
                <div className="mt-3 space-y-2">
                  <OutcomeChip turn={turn} allowMark={allowOutcomeMark} />

                  {needsMark ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={recordingId === turn.id}
                        onClick={() => onRecordOutcome?.(turn, true)}
                        className="rounded-lg bg-ink-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-ink-800 disabled:opacity-50 dark:bg-ink-100 dark:text-ink-950 dark:hover:bg-white"
                      >
                        對
                      </button>
                      <button
                        type="button"
                        disabled={recordingId === turn.id}
                        onClick={() => onRecordOutcome?.(turn, false)}
                        className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs text-ink-700 hover:bg-ink-50 disabled:opacity-50 dark:border-ink-600 dark:bg-ink-900 dark:text-ink-200 dark:hover:bg-ink-800"
                      >
                        錯
                      </button>
                    </div>
                  ) : null}

                  <details className="text-xs text-ink-400">
                    <summary className="cursor-pointer select-none hover:text-ink-600">
                      技術詳情
                    </summary>
                    <div className="mt-2 space-y-2 text-left">
                      <ToolTrace trace={turn.trace} />
                      {turn.trace.learning_trace ? (
                        <LearningTraceView
                          trace={turn.trace.learning_trace as LearningTraceData}
                        />
                      ) : null}
                    </div>
                  </details>
                </div>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

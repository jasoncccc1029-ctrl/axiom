"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { KnowledgeMap } from "@/components/learning/KnowledgeMap";
import { RecommendationCard } from "@/components/learning/RecommendationCard";
import { TrendChart } from "@/components/learning/TrendChart";
import { WeakTopicCard } from "@/components/learning/WeakTopicCard";
import { EmptyState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/lib/auth";
import {
  apiGet,
  listConversations,
  type ConversationSummary,
  type ProgressData,
  type RecommendationsResponse,
} from "@/lib/api";
import { formatMinutes, formatPercent } from "@/lib/utils";

function settle<T>(promise: Promise<T>, ms = 2800): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), ms);
    promise
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        window.clearTimeout(timer);
        resolve(null);
      });
  });
}

function minutesSince(history: ProgressData["learning_history"], days: number) {
  const cutoff = Date.now() - days * 86400000;
  return history
    .filter((item) => {
      const t = Date.parse(item.created_at);
      return Number.isFinite(t) && t >= cutoff;
    })
    .reduce((sum, item) => sum + (item.duration_minutes || 0), 0);
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [recs, setRecs] = useState<RecommendationsResponse | null>(null);
  const [recent, setRecent] = useState<ConversationSummary | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [p, r, conv] = await Promise.all([
        settle(apiGet<ProgressData>("/api/progress")),
        settle(apiGet<RecommendationsResponse>("/api/recommendations")),
        settle(listConversations(1)),
      ]);
      if (cancelled) return;
      setProgress(p);
      setRecs(r);
      setRecent(conv?.[0] ?? null);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const next = recs?.recommendations?.[0];
  const nextHref = next
    ? `/tutor?subject=${encodeURIComponent(next.subject)}&topic=${encodeURIComponent(next.topic)}${
        next.concept ? `&concept=${encodeURIComponent(next.concept)}` : ""
      }`
    : "/tutor";
  const weak = progress?.topic_mastery.filter((item) => item.mastery < 0.6).slice(0, 4) ?? [];
  const hasActivity = Boolean(
    progress &&
      (progress.total_questions > 0 ||
        progress.total_study_minutes > 0 ||
        progress.topic_mastery.length > 0)
  );
  const weekMinutes = useMemo(
    () => (progress ? minutesSince(progress.learning_history, 7) : 0),
    [progress]
  );
  const trendPoints = (progress?.accuracy_trend ?? []).map((point) => ({
    label: point.date,
    value: point.accuracy,
  }));
  const subtitle = user?.name
    ? `${user.name}，從真實學習紀錄看目前狀態。`
    : "從真實學習紀錄看目前狀態。";

  return (
    <div className="pb-8">
      <PageHeader
        title="總覽"
        subtitle={authLoading ? "從真實學習紀錄看目前狀態。" : subtitle}
        action={
          <div className="flex flex-wrap gap-2">
            {recent ? (
              <Link href={`/tutor?conversation=${recent.id}`} className="btn-ghost h-10">
                繼續上次
              </Link>
            ) : null}
            <Link href={nextHref} className="btn-primary h-10">
              {next ? "開始建議題" : "進入教學"}
            </Link>
          </div>
        }
      />

      {!ready ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <LoadingBlock rows={2} />
          <LoadingBlock rows={2} className="hidden sm:block" />
          <LoadingBlock rows={2} className="hidden sm:block" />
        </div>
      ) : !progress ? (
        <EmptyState
          title="目前讀不到學習紀錄"
          description="總覽只顯示真實資料。稍後重試，或先進入教學開始累積紀錄。"
          action={
            <Link href="/tutor" className="btn-primary">
              去教學
            </Link>
          }
        />
      ) : !hasActivity ? (
        <EmptyState
          title="還沒有學習紀錄"
          description="完成幾次教學或練習後，這裡會出現時數、趨勢、知識掌握與弱點。"
          action={
            <Link href="/tutor" className="btn-primary">
              開始第一次練習
            </Link>
          }
        />
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "今天", value: formatMinutes(progress.today_study_minutes) },
              {
                label: progress.learning_history.length ? "近 7 日" : "累計",
                value: progress.learning_history.length
                  ? formatMinutes(weekMinutes)
                  : formatMinutes(progress.total_study_minutes),
              },
              { label: "本週完成", value: `${progress.week_questions_completed}` },
              { label: "正確率", value: formatPercent(progress.accuracy_rate) },
            ].map((item) => (
              <div key={item.label} className="surface-solid px-4 py-4">
                <p className="text-[12px] text-ink-400">{item.label}</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink-950 dark:text-ink-50">
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="surface-solid p-5">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold tracking-tight text-ink-950 dark:text-ink-50">
                  學習趨勢
                </h2>
                <Link href="/progress" className="text-[13px] text-ink-400 hover:text-ink-700 dark:hover:text-ink-200">
                  完整分析
                </Link>
              </div>
              {trendPoints.length ? (
                <TrendChart points={trendPoints} />
              ) : (
                <EmptyState
                  title="還沒有趨勢資料"
                  description="正確率會在累積作答後出現。"
                />
              )}
            </section>

            <section className="surface-solid p-5">
              <h2 className="text-[15px] font-semibold tracking-tight text-ink-950 dark:text-ink-50">
                Learning Recommendation
              </h2>
              <div className="mt-4">
                {next ? (
                  <RecommendationCard {...next} />
                ) : (
                  <EmptyState
                    title="還沒有足夠資料做推薦"
                    description="先練習幾題，這裡會出現有原因的下一步。"
                    action={
                      <Link href="/tutor" className="btn-primary">
                        去教學
                      </Link>
                    }
                  />
                )}
              </div>
            </section>
          </div>

          <section className="mt-8 surface-solid p-5">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink-950 dark:text-ink-50">
              Knowledge Map
            </h2>
            <div className="mt-4">
              {progress.topic_mastery.length ? (
                <KnowledgeMap items={progress.topic_mastery} />
              ) : (
                <EmptyState
                  title="還沒有知識掌握資料"
                  description="練習後，各科目知識點會依掌握程度著色。"
                />
              )}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="mb-3 text-[15px] font-semibold tracking-tight text-ink-950 dark:text-ink-50">
              Weakness Detection
            </h2>
            {weak.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {weak.map((item) => (
                  <WeakTopicCard
                    key={`${item.subject}-${item.topic}`}
                    subject={item.subject}
                    topic={item.topic}
                    mastery={item.mastery}
                    errors={item.consecutive_errors}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="目前沒有低於 60% 的知識點"
                description="弱點會依真實掌握度自動出現。"
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}

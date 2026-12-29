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
import { useI18n } from "@/lib/i18n";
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
  const { t } = useI18n();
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
    ? t("home.namedSubtitle", { name: user.name })
    : t("home.subtitle");

  return (
    <div className="pb-8">
      <PageHeader
        title={t("home.title")}
        subtitle={authLoading ? t("home.subtitle") : subtitle}
        action={
          <div className="flex flex-wrap gap-2">
            {recent ? (
              <Link href={`/tutor?conversation=${recent.id}`} className="btn-ghost h-10">
                {t("home.continue")}
              </Link>
            ) : null}
            <Link href={nextHref} className="btn-primary h-10">
              {next ? t("home.startSuggested") : t("home.enterTutor")}
            </Link>
          </div>
        }
      />

      {!ready ? (
        <LoadingBlock rows={4} />
      ) : !progress ? (
        <EmptyState
          title={t("home.emptyTitle")}
          description={t("home.emptyBody")}
          action={
            <Link href="/tutor" className="btn-primary">
              {t("home.goTutor")}
            </Link>
          }
        />
      ) : !hasActivity ? (
        <EmptyState
          title={t("home.noRecords")}
          description={t("home.noRecordsBody")}
          action={
            <Link href="/tutor" className="btn-primary">
              {t("home.firstPractice")}
            </Link>
          }
        />
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: t("home.today"), value: formatMinutes(progress.today_study_minutes) },
              {
                label: progress.learning_history.length ? t("home.week") : t("home.total"),
                value: progress.learning_history.length
                  ? formatMinutes(weekMinutes)
                  : formatMinutes(progress.total_study_minutes),
              },
              { label: t("home.weekDone"), value: `${progress.week_questions_completed}` },
              { label: t("home.accuracy"), value: formatPercent(progress.accuracy_rate) },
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
                  {t("home.trend")}
                </h2>
                <Link href="/progress" className="text-[13px] text-ink-400 hover:text-ink-700 dark:hover:text-ink-200">
                  {t("home.fullAnalysis")}
                </Link>
              </div>
              {trendPoints.length ? (
                <TrendChart points={trendPoints} />
              ) : (
                <EmptyState
                  title={t("home.noTrend")}
                  description={t("home.noTrendBody")}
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
                    title={t("home.noRec")}
                    description={t("home.noRecBody")}
                    action={
                      <Link href="/tutor" className="btn-primary">
                        {t("home.goTutor")}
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
                  title={t("home.noMap")}
                  description={t("home.noMapBody")}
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
                title={t("home.noWeak")}
                description={t("home.noWeakBody")}
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}

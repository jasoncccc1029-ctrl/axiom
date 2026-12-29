"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import Link from "next/link";
import {
  apiGet,
  type ErrorDNAProfile,
  type ProgressData,
  type RecommendationsResponse,
  type StudentModel,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { formatMinutes, formatPercent, learnerNote } from "@/lib/utils";
import { LearningProgress } from "@/components/learning/LearningProgress";
import { WeakTopicCard } from "@/components/learning/WeakTopicCard";
import { MasteryTree } from "@/components/learning/MasteryTree";
import { RecommendationCard } from "@/components/learning/RecommendationCard";
import { KnowledgeMap } from "@/components/learning/KnowledgeMap";
import { TrendChart } from "@/components/learning/TrendChart";

export default function ProgressPage() {
  const { t } = useI18n();
  const [data, setData] = useState<ProgressData | null>(null);
  const [student, setStudent] = useState<StudentModel | null>(null);
  const [errorDna, setErrorDna] = useState<ErrorDNAProfile | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationsResponse | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [progress, studentData, recs] = await Promise.all([
        apiGet<ProgressData>("/api/progress"),
        apiGet<StudentModel>("/api/student"),
        apiGet<RecommendationsResponse>("/api/recommendations").catch(() => null),
      ]);
      const top = recs?.recommendations?.[0];
      const dnaQs = new URLSearchParams();
      if (top?.subject) dnaQs.set("subject", top.subject);
      if (top?.topic) dnaQs.set("topic", top.topic);
      const dna = await apiGet<ErrorDNAProfile>(
        `/api/student/error-dna${dnaQs.toString() ? `?${dnaQs}` : ""}`
      ).catch(() => null);
      setData(progress);
      setStudent(studentData);
      setErrorDna(dna);
      setRecommendations(recs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const weakTopics = data?.topic_mastery.filter((item) => item.mastery < 0.6) ?? [];
  const mastery =
    student?.mastery ??
    data?.topic_mastery.map((item) => ({
      ...item,
      confidence: 0,
      correct_attempts: 0,
      last_practiced_at: null,
      next_review_at: null,
    })) ??
    [];
  const recs = recommendations?.recommendations ?? [];
  const frequentErrors = errorDna?.most_frequent_error_types ?? [];
  const hasActivity = Boolean(
    data && (data.total_questions > 0 || data.total_study_minutes > 0 || mastery.length)
  );

  return (
    <div>
      <PageHeader
        title={t("command.analysis")}
        subtitle={t("page.progressSubtitle")}
        action={
          <Link href="/tutor" className="btn-primary">
            {t("home.goTutor")}
          </Link>
        }
      />

      {loading ? <LoadingBlock rows={5} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading && !error && data && !hasActivity ? (
        <EmptyState
          title="還沒有練習紀錄"
        />
      ) : null}

      {!loading && !error && data && hasActivity ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "時間", value: formatMinutes(data.total_study_minutes) },
              { label: "題數", value: `${data.total_questions}` },
              { label: "正確率", value: formatPercent(data.accuracy_rate) },
            ].map((item, i) => (
              <div
                key={item.label}
                className="panel-quiet px-4 py-4 animate-fadeUp"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <p className="text-[12px] text-ink-400">{item.label}</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink-950 dark:text-ink-50">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <section className="panel p-6">
            <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">建議</h2>
            {recs.length ? (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {recs.slice(0, 4).map((item) => (
                  <RecommendationCard key={`${item.subject}-${item.topic}`} {...item} />
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState
                  title="還沒有足夠資料做推薦"
                  description={learnerNote(
                    recommendations?.message || data.data_message,
                    "先練習幾題，這裡會出現有原因的下一步建議。"
                  )}
                  action={
                    <Link href="/tutor" className="btn-primary">
                      去教學
                    </Link>
                  }
                />
              </div>
            )}
          </section>

          {data.topic_mastery.length ? (
            <section className="panel p-6 animate-fadeUp">
              <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">Knowledge Map</h2>
              <div className="mt-5">
                <KnowledgeMap items={data.topic_mastery} />
              </div>
            </section>
          ) : null}

          {data.subject_abilities.length ? (
            <section className="panel p-6 animate-fadeUp">
              <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">科目</h2>
              <div className="mt-5 space-y-4">
                {data.subject_abilities.map((s) => (
                  <div key={s.subject}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-ink-800 dark:text-ink-100">{s.subject}</span>
                      <span className="text-ink-500">
                        {s.score}%，{s.questions}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                      <div
                        className="h-full origin-left rounded-full bg-accent-500 transition-transform"
                        style={{ transform: `scaleX(${Math.min(1, s.score / 100)})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {mastery.length ? (
            <section className="panel p-6">
              <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">掌握</h2>
              <div className="mt-5">
                <MasteryTree mastery={mastery} />
              </div>
            </section>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            {frequentErrors.length || data.mistake_patterns.length ? (
              <section className="panel p-6">
                <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">錯因</h2>
                <ul className="mt-4 space-y-2">
                  {frequentErrors.length
                    ? frequentErrors.slice(0, 6).map((item) => (
                        <li
                          key={item.error_type}
                          className="rounded-xl bg-red-50/70 p-3 text-sm text-ink-700 dark:bg-red-950/40 dark:text-ink-200"
                        >
                          <span className="font-medium text-ink-900 dark:text-ink-50">{item.error_type}</span>
                          <span className="text-ink-500"> · {item.count} 次</span>
                          {item.evidence?.[0]?.detail ? (
                            <p className="mt-1 text-xs text-ink-500">
                              例：{item.evidence[0].detail}
                            </p>
                          ) : null}
                        </li>
                      ))
                    : data.mistake_patterns.map((item) => (
                        <li
                          key={`${item.pattern}-${item.topic}`}
                          className="rounded-xl bg-red-50/70 p-3 text-sm text-ink-700 dark:bg-red-950/40 dark:text-ink-200"
                        >
                          {item.pattern} · {item.count}
                        </li>
                      ))}
                </ul>
                {(() => {
                  const focusSubject =
                    errorDna?.subject ||
                    recommendations?.recommendations?.[0]?.subject ||
                    null;
                  const focusTopic =
                    errorDna?.topic ||
                    recommendations?.recommendations?.[0]?.topic ||
                    null;
                  if (!focusSubject) return null;
                  return (
                    <Link
                      href={`/tutor?subject=${encodeURIComponent(focusSubject)}${
                        focusTopic ? `&topic=${encodeURIComponent(focusTopic)}` : ""
                      }`}
                      className="mt-4 inline-flex text-sm font-medium text-accent-700 hover:text-ink-950 dark:text-accent-300 dark:hover:text-white"
                    >
                      針對錯因去練習 →
                    </Link>
                  );
                })()}
              </section>
            ) : null}
            {data.accuracy_trend.length ? (
              <section className="panel p-6">
                <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">趨勢</h2>
                <div className="mt-4">
                  <TrendChart
                    points={data.accuracy_trend.map((point) => ({
                      label: point.date,
                      value: point.accuracy,
                    }))}
                  />
                </div>
                <div className="mt-4 space-y-3">
                  {data.accuracy_trend.map((point) => (
                    <LearningProgress
                      key={point.date}
                      label={point.date}
                      value={point.accuracy}
                      detail={`${point.correct}/${point.attempted}`}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          {weakTopics.length ? (
            <section className="panel p-6">
              <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">弱點</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {weakTopics.map((item) => (
                  <WeakTopicCard
                    key={`${item.subject}-${item.topic}`}
                    subject={item.subject}
                    topic={item.topic}
                    mastery={item.mastery}
                    errors={item.consecutive_errors}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {data.strengths.length ? (
            <section className="panel p-6 animate-fadeUp">
              <h2 className="text-lg font-semibold tracking-tight text-ink-950 dark:text-ink-50">優勢</h2>
              <ul className="mt-4 space-y-2">
                {data.strengths.map((s) => (
                  <li
                    key={s}
                    className="rounded-xl bg-accent-50 px-3 py-2 text-sm text-accent-900 dark:bg-accent-950/40 dark:text-accent-100"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

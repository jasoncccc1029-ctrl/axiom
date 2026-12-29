"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Target } from "lucide-react";
import { EmptyState, FIELD, PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { answerChallenge, getChallengeToday, type ChallengeToday } from "@/lib/cohort";

export default function ChallengesPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [data, setData] = useState<ChallengeToday | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    void getChallengeToday()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "載入失敗"));
  }, []);

  async function submit(e: FormEvent, itemId: number) {
    e.preventDefault();
    if (!user) return;
    const answer = (answers[itemId] || "").trim();
    if (!answer) return;
    setBusy(itemId);
    try {
      const result = await answerChallenge(itemId, answer);
      setData((prev) =>
        prev
          ? {
              ...prev,
              stats: result.stats,
              items: prev.items.map((item) =>
                item.id === itemId
                  ? { ...item, answered: true, is_correct: result.is_correct, explanation: result.explanation, your_answer: answer }
                  : item
              ),
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "送出失敗");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.challenges")} subtitle={t("page.challengesSubtitle")} />
      {data?.stats ? (
        <p className="px-4 py-3 text-[13px] tabular-nums text-neutral-500">
          連續 {data.stats.streak} 天 · 作答 {data.stats.attempted} · 正確 {data.stats.correct}
          {data.stats.accuracy !== null ? ` · 正確率 ${Math.round(data.stats.accuracy * 100)}%` : ""}
        </p>
      ) : null}
      {error ? <p className="px-4 py-3 text-[14px] text-red-600">{error}</p> : null}
      {!data && !error ? <p className="px-4 py-8 text-[14px] text-neutral-500">載入今天的題目…</p> : null}
      {data && data.items.length === 0 ? (
        <EmptyState icon={Target} title="今天還沒有挑戰題" hint="題庫接上後，這裡會出現各科一題。" />
      ) : null}
      {data?.items.map((item) => (
        <section key={item.id} className="border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <p className="text-[12px] font-medium text-accent-700 dark:text-accent-300">{item.subject} · {item.source}</p>
          <p className="mt-2 text-[15px] leading-7">{item.prompt}</p>
          {item.answered ? (
            <p className="mt-3 text-[14px] leading-6 text-neutral-600 dark:text-neutral-300">
              {item.is_correct ? "答對了。" : `這次沒對。你寫了「${item.your_answer}」。`} {item.explanation}
            </p>
          ) : user ? (
            <form onSubmit={(e) => void submit(e, item.id)} className="mt-3 flex gap-2">
              <input
                value={answers[item.id] || ""}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))}
                className={FIELD}
                placeholder="寫下你的答案"
              />
              <button type="submit" className={btn("accent", "md")} disabled={busy === item.id}>
                送出
              </button>
            </form>
          ) : (
            <Link href="/login?next=/tongjie/challenges" className={btn("accent", "sm", "mt-3")}>
              登入後作答
            </Link>
          )}
        </section>
      ))}
    </div>
  );
}

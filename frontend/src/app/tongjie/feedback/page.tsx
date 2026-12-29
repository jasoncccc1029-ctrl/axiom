"use client";

import { FormEvent, useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { EmptyState, FIELD, FIELD_BOX, PageHeader, btn } from "@/components/tongjie/ui";
import { useI18n } from "@/lib/i18n";
import { listMyFeedback, submitFeedback, type FeedbackRow } from "@/lib/quiz";
import { cn } from "@/lib/utils";

const KINDS = ["意見", "問題", "建議", "其他"] as const;

export default function FeedbackPage() {
  const { t } = useI18n();
  const [kind, setKind] = useState<(typeof KINDS)[number]>("意見");
  const [body, setBody] = useState("");
  const [page, setPage] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [rows, setRows] = useState<FeedbackRow[]>([]);

  useEffect(() => {
    void listMyFeedback()
      .then(setRows)
      .catch(() => setRows([]));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (text.length < 4) {
      setError("請寫至少幾個字，我們才知道要看什麼。");
      return;
    }
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const created = await submitFeedback({ kind, body: text, page: page.trim(), contact: contact.trim() });
      setRows((prev) => [created, ...prev]);
      setBody("");
      setDone("已收到。這則意見會留在你的回饋紀錄裡。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "送出失敗，請稍後再試。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("settings.feedback")} subtitle={t("page.feedbackSubtitle")} />
      <form onSubmit={(event) => void onSubmit(event)} className="space-y-3 px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setKind(item)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950/15 dark:focus-visible:ring-white/20",
                kind === item ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300"
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className={FIELD_BOX}
          rows={6}
          maxLength={2000}
          placeholder="例如：對戰倒數太快、書榜想加某個篩選、手機頁首被擋住。"
        />
        <input value={page} onChange={(event) => setPage(event.target.value)} className={FIELD} placeholder="相關頁面，可空白。例如 /tongjie/quiz" />
        <input value={contact} onChange={(event) => setContact(event.target.value)} className={FIELD} placeholder="聯絡方式，可空白。方便我們回你。" />
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12.5px] tabular-nums text-neutral-500">{body.trim().length} / 2000</p>
          <button type="submit" className={btn("accent", "md")} disabled={busy}>
            {busy ? "送出中…" : "送出意見"}
          </button>
        </div>
        {error ? <p className="text-[13.5px] text-red-600">{error}</p> : null}
        {done ? <p className="text-[13.5px] text-emerald-700 dark:text-emerald-300">{done}</p> : null}
      </form>
      <section className="px-4 pb-8">
        <h2 className="text-[13px] font-semibold text-neutral-500">你送過的意見</h2>
        {rows.length === 0 ? (
          <EmptyState icon={MessageSquareText} title="還沒有回饋" hint="送出後，這裡會留下你寫過的內容。" />
        ) : (
          <ul className="mt-3 space-y-2">
            {rows.map((row) => (
              <li key={row.id} className="rounded-2xl border border-black/[0.08] px-3.5 py-3 dark:border-white/[0.1]">
                <p className="text-[12.5px] text-neutral-500">
                  {row.kind}
                  {row.page ? ` · ${row.page}` : ""}
                </p>
                <p className="mt-1 text-[14.5px] leading-6">{row.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

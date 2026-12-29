"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Vote } from "lucide-react";
import { EmptyState, FIELD_BOX, PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { createPoll, listPolls, votePoll, type Poll } from "@/lib/cohort";

export default function PollsPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<Poll[]>([]);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState("英文\n數學A");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listPolls().then(setRows).catch(() => setRows([]));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await createPoll({
        question,
        board: "",
        options: options.split("\n").map((item) => item.trim()).filter(Boolean),
      });
      setRows((prev) => [created, ...prev]);
      setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "建立失敗");
    }
  }

  async function vote(poll: Poll, optionId: number) {
    const next = await votePoll(poll.id, optionId);
    setRows((prev) => prev.map((item) => (item.id === poll.id ? next : item)));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.polls")} subtitle={t("page.pollsSubtitle")} />
      {user ? (
        <form onSubmit={(e) => void submit(e)} className="space-y-2 border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="投票題目" className={FIELD_BOX} />
          <textarea value={options} onChange={(e) => setOptions(e.target.value)} className={FIELD_BOX} rows={3} placeholder="每行一個選項，2 到 4 個" />
          <button type="submit" className={btn("accent", "md")} disabled={!question.trim()}>發起投票</button>
          {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
        </form>
      ) : (
        <p className="px-4 py-4 text-[14px] text-neutral-500">
          登入後可以投票。<Link href="/login?next=/tongjie/polls" className="ml-2 text-accent-600">登入</Link>
        </p>
      )}
      {rows.length === 0 ? <EmptyState icon={Vote} title="還沒有投票" hint="可以問今晚先讀哪一科這類具體問題。" /> : null}
      {rows.map((poll) => (
        <section key={poll.id} className="border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <p className="text-[15px] font-semibold">{poll.question}</p>
          <p className="mt-1 text-[12px] text-neutral-500">{poll.total} 票</p>
          <div className="mt-3 space-y-2">
            {poll.options.map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={!user}
                onClick={() => void vote(poll, option.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] ${poll.my_vote === option.id ? "bg-accent-600 text-white" : "bg-neutral-100 dark:bg-white/[0.06]"}`}
              >
                <span>{option.label}</span>
                <span className="tabular-nums">{option.votes}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

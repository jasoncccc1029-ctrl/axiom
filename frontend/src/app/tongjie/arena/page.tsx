"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Swords } from "lucide-react";
import { EmptyState, FIELD_BOX, PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { CHALLENGE_SUBJECTS } from "@/lib/community";
import { createArena, listArena, type ArenaProblem } from "@/lib/cohort";

export default function ArenaPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<ArenaProblem[]>([]);
  const [subject, setSubject] = useState("數學A");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [expected, setExpected] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listArena().then(setRows).catch(() => setRows([]));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await createArena({ subject, title, body, expected_answer: expected });
      setRows((prev) => [created, ...prev]);
      setTitle("");
      setBody("");
      setExpected("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "出題失敗");
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.arena")} subtitle={t("page.arenaSubtitle")} />
      {user ? (
        <form onSubmit={(e) => void submit(e)} className="space-y-2 border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className={FIELD_BOX}>
            {CHALLENGE_SUBJECTS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="題目標題" className={FIELD_BOX} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="題幹。請出自己的題，不要貼整份考卷。" className={FIELD_BOX} rows={4} />
          <input value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="參考答案，可空白。有填的話，解法含這個答案會先被標成已確認。" className={FIELD_BOX} />
          <button type="submit" className={btn("accent", "md")} disabled={!title.trim() || !body.trim()}>出題</button>
          {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
        </form>
      ) : (
        <p className="px-4 py-4 text-[14px] text-neutral-500">
          登入後可以出題。<Link href="/login?next=/tongjie/arena" className="ml-2 text-accent-600">登入</Link>
        </p>
      )}
      {rows.length === 0 ? <EmptyState icon={Swords} title="還沒有人出題" hint="先出一題你自己會解、也講得清楚的題目。" /> : null}
      {rows.map((row) => (
        <Link key={row.id} href={`/tongjie/arena/${row.id}`} className="block border-b border-black/[0.08] px-4 py-3.5 hover:bg-neutral-50 dark:border-white/[0.1] dark:hover:bg-white/[0.03]">
          <p className="text-[12px] text-neutral-500">{row.subject} · 已確認解法 {row.verified_count ?? 0}</p>
          <p className="mt-1 text-[15px] font-semibold">{row.title}</p>
        </Link>
      ))}
    </div>
  );
}

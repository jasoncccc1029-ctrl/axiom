"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PageHeader, FIELD, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { getArena, solveArena, verifyArenaSolution, type ArenaProblem } from "@/lib/cohort";

export default function ArenaDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useI18n();
  const [problem, setProblem] = useState<ArenaProblem | null>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getArena(Number(params.id))
      .then(setProblem)
      .catch((err) => setError(err instanceof Error ? err.message : "載入失敗"));
  }, [params.id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!problem || !body.trim()) return;
    try {
      setProblem(await solveArena(problem.id, body.trim()));
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "送出失敗");
    }
  }

  if (!problem) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageHeader title={t("nav.solver")} back="/tongjie/arena" />
        <p className="px-4 py-8 text-[14px] text-neutral-500">{error || "載入中…"}</p>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={problem.title} subtitle={problem.subject} back="/tongjie/arena" />
      <p className="whitespace-pre-wrap px-4 py-4 text-[15px] leading-7">{problem.body}</p>
      <h2 className="px-4 text-[13px] font-semibold text-neutral-500">解法</h2>
      {(problem.solutions || []).length === 0 ? <p className="px-4 py-6 text-[14px] text-neutral-500">還沒有可公開的解法。</p> : null}
      {(problem.solutions || []).map((item) => (
        <div key={item.id} className="border-b border-black/[0.08] px-4 py-3 dark:border-white/[0.1]">
          <p className="text-[12px] text-neutral-500">{item.verified ? "已確認" : "待確認"}</p>
          <p className="mt-1 whitespace-pre-wrap text-[15px] leading-7">{item.body}</p>
          {problem.mine && !item.verified ? (
            <button type="button" className={btn("soft", "sm", "mt-2")} onClick={() => void verifyArenaSolution(item.id).then(setProblem)}>
              確認這則解法
            </button>
          ) : null}
        </div>
      ))}
      {user ? (
        <form onSubmit={(e) => void submit(e)} className="flex gap-2 px-4 py-4">
          <input value={body} onChange={(e) => setBody(e.target.value)} className={FIELD} placeholder="寫下你的解法" />
          <button type="submit" className={btn("accent", "md")}>送出</button>
        </form>
      ) : null}
      {error ? <p className="px-4 pb-4 text-[13px] text-red-600">{error}</p> : null}
    </div>
  );
}

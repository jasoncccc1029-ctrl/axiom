"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CommunityNav } from "@/components/community/CommunityNav";
import { CountdownHero, SessionBoard } from "@/components/community/CountdownHero";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import {
  daysLabel,
  formatDay,
  getCommunityHome,
  type CommunityHome,
} from "@/lib/community";

const KIT_KEY = "axiom-gsat-kit";

export default function CommunityHomePage() {
  const [data, setData] = useState<CommunityHome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [packed, setPacked] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getCommunityHome());
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入學測社群");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    try {
      const raw = localStorage.getItem(KIT_KEY);
      if (raw) setPacked(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
  }, [load]);

  function toggleKit(item: string) {
    setPacked((prev) => {
      const next = prev.includes(item) ? prev.filter((name) => name !== item) : [...prev, item];
      localStorage.setItem(KIT_KEY, JSON.stringify(next));
      return next;
    });
  }

  return (
    <div>
      <CommunityNav />
      {loading ? <LoadingBlock rows={4} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {data ? (
        <div className="space-y-8">
          <CountdownHero exam={data.exam} />
          <SessionBoard exam={data.exam} />

          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/community/books" className="panel p-4">
              <p className="text-xs text-ink-400">參考書排行</p>
              <p className="mt-2 font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                同學在評分
              </p>
              <p className="mt-1 text-sm text-ink-500">1 到 5 分，同一本書可以改分數。</p>
            </Link>
            <Link href="/community/plan" className="panel p-4">
              <p className="text-xs text-ink-400">計畫表</p>
              <p className="mt-2 font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                {data.plan_open_count > 0 ? `還有 ${data.plan_open_count} 項` : "還沒有計畫"}
              </p>
              <p className="mt-1 text-sm text-ink-500">可以套用考前四週的起點。</p>
            </Link>
            <Link href="/community/advice" className="panel p-4">
              <p className="text-xs text-ink-400">學長姐建議</p>
              <p className="mt-2 font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                做法比級分有用
              </p>
              <p className="mt-1 text-sm text-ink-500">寫程度、實際做法、不會再做的事。</p>
            </Link>
            <Link href="/community/board" className="panel p-4">
              <p className="text-xs text-ink-400">看板</p>
              <p className="mt-2 font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                六科加上考場
              </p>
              <p className="mt-1 text-sm text-ink-500">討論題目、時間分配和入場細節。</p>
            </Link>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-sm font-medium text-ink-800 dark:text-ink-200">最近的看板</h2>
                <Link href="/community/board" className="text-xs text-ink-400 hover:text-ink-700">
                  全部
                </Link>
              </div>
              <div className="space-y-2">
                {data.latest_posts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/community/board/${post.id}`}
                    className="block rounded-2xl border border-ink-100 bg-white px-4 py-3 dark:border-ink-700 dark:bg-ink-900"
                  >
                    <p className="text-xs text-accent-700 dark:text-accent-300">{post.board}</p>
                    <p className="mt-1 text-sm text-ink-950 dark:text-ink-50">{post.title}</p>
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-sm font-medium text-ink-800 dark:text-ink-200">學長姐建議</h2>
                <Link href="/community/advice" className="text-xs text-ink-400 hover:text-ink-700">
                  全部
                </Link>
              </div>
              <div className="space-y-2">
                {data.latest_advice.map((post) => (
                  <Link
                    key={post.id}
                    href={`/community/board/${post.id}`}
                    className="block rounded-2xl border border-ink-100 bg-white px-4 py-3 dark:border-ink-700 dark:bg-ink-900"
                  >
                    <p className="text-xs text-ink-400">
                      {[post.highlight, post.author_name].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-1 text-sm text-ink-950 dark:text-ink-50">{post.title}</p>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {data.plan_preview.length ? (
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-sm font-medium text-ink-800 dark:text-ink-200">還沒做完的計畫</h2>
                <Link href="/community/plan" className="text-xs text-ink-400 hover:text-ink-700">
                  計畫表
                </Link>
              </div>
              <ul className="space-y-2">
                {data.plan_preview.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-baseline justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3 text-sm dark:border-ink-700 dark:bg-ink-900"
                  >
                    <span className="text-ink-950 dark:text-ink-50">
                      {task.subject ? <span className="text-ink-400">{task.subject} · </span> : null}
                      {task.title}
                    </span>
                    <span className="shrink-0 text-xs text-ink-400">{formatDay(task.due_on)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="panel p-5">
              <h2 className="font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                重要日期
              </h2>
              <ul className="mt-4 space-y-3">
                {data.exam.milestones.map((item) => (
                  <li key={item.date} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-ink-800 dark:text-ink-100">{item.label}</span>
                    <span className="shrink-0 text-ink-400">
                      {formatDay(item.date)} · {daysLabel(item.days_left)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-ink-400">成績與試務日期以大考中心網站公告為準。</p>
            </div>
            <div className="panel p-5">
              <h2 className="font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                進場前核對
              </h2>
              <ul className="mt-4 space-y-2">
                {data.exam.kit.map((item) => (
                  <li key={item}>
                    <label className="flex items-start gap-2.5 text-sm text-ink-700 dark:text-ink-200">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={packed.includes(item)}
                        onChange={() => toggleKit(item)}
                      />
                      <span className={packed.includes(item) ? "text-ink-400 line-through" : ""}>
                        {item}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-ink-400">勾選只存在這台裝置。</p>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-medium text-ink-800 dark:text-ink-200">入場規定</h2>
            <ul className="space-y-2">
              {data.exam.rules.map((rule) => (
                <li
                  key={rule}
                  className="rounded-2xl border border-ink-100 bg-white/70 px-4 py-3 text-sm text-ink-600 dark:border-ink-700 dark:bg-ink-900/60 dark:text-ink-300"
                >
                  {rule}
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}
    </div>
  );
}

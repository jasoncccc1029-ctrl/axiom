"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, FileSearch, Search, Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { btn, Chip, EmptyState, FIELD, LINE, PageHeader, ROW_HOVER, Tag } from "@/components/tongjie/ui";
import { ESSAYS } from "@/lib/essays";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const FILTERS = ["全部", "知性", "情意"] as const;

export default function EssaysPage() {
  const { t } = useI18n();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("全部");
  const [q, setQ] = useState("");
  const router = useRouter();
  const needle = q.trim();
  const rows = ESSAYS.filter(
    (item) =>
      (filter === "全部" || item.type === filter) &&
      (!needle || item.title.includes(needle) || item.prompt.includes(needle) || item.body.some((line) => line.includes(needle)))
  );
  const randomEssay = () => {
    const pool = rows.length ? rows : ESSAYS;
    router.push(`/tongjie/essays/${pool[Math.floor(Math.random() * pool.length)].id}`);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("settings.essays")} subtitle={t("page.essaysSubtitle", { count: ESSAYS.length })} />
      <div className={cn("border-b px-4 pb-3 pt-3", LINE)}>
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜尋題目或內容，例如 人工智慧、掌聲"
              className={cn(FIELD, "pl-10")}
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            {FILTERS.map((name) => (
              <Chip key={name} active={filter === name} onClick={() => setFilter(name)}>
                {name}
              </Chip>
            ))}
            <button type="button" onClick={randomEssay} className={btn("accent", "sm", "ml-auto")}>
              <Shuffle className="h-3.5 w-3.5" />
              隨機一篇
            </button>
          </div>
        </div>
      </div>
      {rows.length === 0 ? <EmptyState icon={FileSearch} title="沒有符合的文章" hint="換個關鍵字，或把分類切回「全部」。" /> : null}
      <ul>
        {rows.map((essay) => {
          const count = essay.body.join("").length;
          return (
            <li key={essay.id} className={cn("border-b", LINE)}>
              <Link href={`/tongjie/essays/${essay.id}`} className={cn("group flex items-start gap-3 px-4 py-4 active:bg-neutral-100/70 dark:active:bg-white/[0.04]", ROW_HOVER)}>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <Tag tone={essay.type === "知性" ? "accent" : "warm"}>{essay.type}題</Tag>
                    <span className="text-[12.5px] tabular-nums text-neutral-400">約 {count} 字</span>
                  </span>
                  <h2 className="mt-2 text-[17px] font-semibold leading-[1.45] tracking-tight">{essay.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-[14px] leading-[1.7] text-neutral-600 dark:text-neutral-400">{essay.body[0]}</p>
                </span>
                <ChevronRight className="mt-9 h-4 w-4 shrink-0 text-neutral-300 dark:text-neutral-600" />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="px-4 py-6 text-[12px] leading-5 text-neutral-400">
        這裡有知性題 24 篇、情意題 24 篇。這些文章是為 Axiom community 寫的練習文，不是歷屆閱卷範文，沒有官方分數。先掌握每篇的寫法重點，寫的時候用自己的例子。
      </p>
    </div>
  );
}

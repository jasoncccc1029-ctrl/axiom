"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/tongjie/ui";
import { useI18n } from "@/lib/i18n";
import { getLeaderboard, type Leaderboard } from "@/lib/cohort";

export default function LeaderboardPage() {
  const { t } = useI18n();
  const [data, setData] = useState<Leaderboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getLeaderboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "載入失敗"));
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.leaderboard")} subtitle={data ? t("page.leaderboardWeek", { week: data.week_start }) : t("page.leaderboardSubtitle")} />
      {data ? <p className="px-4 py-3 text-[13px] leading-6 text-neutral-500">{data.note}</p> : null}
      {error ? <p className="px-4 py-3 text-[14px] text-red-600">{error}</p> : null}
      {data && data.rows.length === 0 ? <EmptyState icon={Trophy} title="這週還沒有可排行的紀錄" hint="答對挑戰、發文、回覆或完成計畫後，才會出現在這裡。" /> : null}
      {data?.rows.map((row, index) => (
        <Link key={row.user_id} href={row.handle ? `/tongjie/u/${row.handle}` : "/tongjie"} className="flex items-center justify-between border-b border-black/[0.08] px-4 py-3.5 dark:border-white/[0.1]">
          <div>
            <p className="text-[15px] font-semibold">{index + 1}. {row.name}</p>
            <p className="text-[12px] text-neutral-500">挑戰 {row.parts.challenge} · 貼文 {row.parts.posts} · 回覆 {row.parts.comments} · 計畫 {row.parts.plan}</p>
          </div>
          <span className="tabular-nums text-[16px] font-semibold">{row.score}</span>
        </Link>
      ))}
    </div>
  );
}

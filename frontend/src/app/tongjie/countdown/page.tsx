"use client";

import { useEffect, useState } from "react";
import { TopicFeed } from "@/components/tongjie/TopicFeed";
import { LINE } from "@/components/tongjie/ui";
import { useI18n } from "@/lib/i18n";
import { getCountdown, type CountdownStage } from "@/lib/cohort";
import { cn } from "@/lib/utils";

export default function CountdownPage() {
  const { t } = useI18n();
  const [stage, setStage] = useState<CountdownStage | null>(null);

  useEffect(() => {
    void getCountdown().then(setStage).catch(() => setStage(null));
  }, []);

  return (
    <TopicFeed
      title={t("more.countdown")}
      subtitle={stage ? t("page.countdownDays", { label: stage.label, days: stage.days_left }) : t("page.countdownFallback")}
      topic="倒數"
      composeHref="/tongjie/countdown"
      emptyTitle="這個階段還沒有人留言"
      emptyHint="寫下你這週實際完成的進度，或考前還想確認的事。"
      extra={
        stage ? (
          <section className={cn("border-b px-4 py-4", LINE)}>
            <p className="text-[12px] font-medium text-neutral-500">116 學測</p>
            <p className="mt-1 text-[28px] font-semibold tabular-nums">{stage.phase === "before" ? stage.days_left : stage.label}</p>
            <p className="mt-1 text-[13px] text-neutral-500">日期以大考中心公告為準。這裡只整理同學自己的準備節奏。</p>
          </section>
        ) : null
      }
    />
  );
}

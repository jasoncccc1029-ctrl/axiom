"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, FileQuestion, Lightbulb } from "lucide-react";
import { btn, CARD, EmptyState, LINE, PageHeader, Tag } from "@/components/tongjie/ui";
import { ESSAYS } from "@/lib/essays";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function EssayPage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const index = ESSAYS.findIndex((item) => item.id === params.id);
  const essay = ESSAYS[index];

  if (!essay) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageHeader title={t("settings.essays")} back="/tongjie/essays" />
        <EmptyState
          icon={FileQuestion}
          title="找不到這篇"
          action={
            <Link href="/tongjie/essays" className={btn("soft", "md")}>
              回範文
            </Link>
          }
        />
      </div>
    );
  }

  const next = ESSAYS[(index + 1) % ESSAYS.length];
  const count = essay.body.join("").length;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader
        title={t("settings.essays")}
        back="/tongjie/essays"
        right={
          <span className="flex items-center gap-2">
            <Tag tone={essay.type === "知性" ? "accent" : "warm"}>{essay.type}題</Tag>
            <span className="text-[12.5px] tabular-nums text-neutral-400">約 {count} 字</span>
          </span>
        }
      />
      <article className="px-5 pb-10 pt-7 sm:px-8">
        <h1 className="text-[26px] font-semibold leading-[1.35] tracking-tight">{essay.title}</h1>
        <div className="mt-5 rounded-2xl border-l-[3px] border-accent-500 bg-accent-500/[0.06] px-4 py-3.5 dark:bg-accent-400/[0.07]">
          <p className="text-[12px] font-semibold text-accent-700 dark:text-accent-300">題目</p>
          <p className="mt-1 text-[14.5px] leading-[1.8] text-neutral-700 dark:text-neutral-300">{essay.prompt}</p>
        </div>
        <div className="mt-8 space-y-5">
          {essay.body.map((paragraph, i) => (
            <p key={i} className="text-[16.5px] leading-[2] tracking-[0.015em] text-neutral-800 dark:text-neutral-200">
              {paragraph}
            </p>
          ))}
        </div>
        <section className={cn(CARD, "mt-10 p-4")}>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-neutral-500">
            <Lightbulb className="h-4 w-4 text-amber-500" strokeWidth={2} />
            寫法重點
          </h2>
          <p className="mt-2 text-[15px] leading-[1.85] text-neutral-700 dark:text-neutral-300">{essay.note}</p>
        </section>
        <Link
          href={`/tongjie/essays/${next.id}`}
          className={cn(
            "group mt-4 flex items-center gap-3 rounded-2xl border px-4 py-3.5 transition duration-150 hover:border-accent-500/40 hover:bg-neutral-50 active:translate-y-px dark:hover:bg-white/[0.03]",
            LINE
          )}
        >
          <span className="min-w-0 flex-1">
            <span className="text-[12px] text-neutral-500">下一篇</span>
            <span className="mt-0.5 block truncate text-[15px] font-semibold">{next.title}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400" />
        </Link>
      </article>
    </div>
  );
}

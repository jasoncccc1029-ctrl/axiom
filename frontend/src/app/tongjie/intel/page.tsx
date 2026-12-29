"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/tongjie/ui";
import { useI18n } from "@/lib/i18n";
import { getIntel, type IntelPayload } from "@/lib/cohort";

function plainSummary(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*[\*\-]\s+/gm, "")
    .replace(/\*\*/g, "")
    .trim();
}

export default function IntelPage() {
  const { t } = useI18n();
  const [data, setData] = useState<IntelPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getIntel()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "載入失敗"));
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.intel")} subtitle={t("page.intelSubtitle")} />
      {error ? <p className="px-4 py-6 text-[14px] text-red-600">{error}</p> : null}
      {!data && !error ? <p className="px-4 py-8 text-[14px] text-neutral-500">整理中…</p> : null}
      {data && data.sources.length === 0 ? <EmptyState icon={Sparkles} title="還沒有可貼文可整理" hint="有真實討論之後，這裡才會出現摘要與來源。" /> : null}
      {data?.summary ? <p className="whitespace-pre-wrap px-4 py-4 text-[15px] leading-7">{plainSummary(data.summary)}</p> : null}
      {data?.note ? <p className="px-4 pb-3 text-[12.5px] text-neutral-500">{data.note}</p> : null}
      {data?.sources.map((item) => (
        <Link key={item.id} href={item.href} className="block border-b border-black/[0.08] px-4 py-3 dark:border-white/[0.1]">
          <p className="text-[12px] text-neutral-500">#{item.id} · {item.board}</p>
          <p className="mt-1 text-[15px] font-semibold">{item.title}</p>
          <p className="mt-1 text-[13px] text-neutral-500">{item.excerpt}</p>
        </Link>
      ))}
    </div>
  );
}

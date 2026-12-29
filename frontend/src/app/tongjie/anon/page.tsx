"use client";

import { TopicFeed } from "@/components/tongjie/TopicFeed";
import { useI18n } from "@/lib/i18n";

export default function AnonymousPage() {
  const { t } = useI18n();
  return (
    <TopicFeed
      title={t("more.anon")}
      subtitle={t("page.anonDetail")}
      topic="匿名"
      anonymous
      composeHref="/tongjie/anon"
      emptyTitle="匿名角落還沒有貼文"
      emptyHint="可以匿名問不敢公開問的準備問題。請不要留下可識別身分的資料。"
    />
  );
}

"use client";

import { TopicFeed } from "@/components/tongjie/TopicFeed";
import { useI18n } from "@/lib/i18n";

export default function ScoresPage() {
  const { t } = useI18n();
  return (
    <TopicFeed
      title={t("more.scores")}
      subtitle={t("page.scoresDetail")}
      topic="成績"
      anonymous
      composeHref="/tongjie/scores"
      emptyTitle="還沒有人分享成績"
      emptyHint="可以匿名寫下這次模考的級分，以及你接下來要補哪一塊。"
    />
  );
}

"use client";

import { TopicFeed } from "@/components/tongjie/TopicFeed";
import { useI18n } from "@/lib/i18n";

export default function ShowcasePage() {
  const { t } = useI18n();
  return (
    <TopicFeed
      title={t("more.showcase")}
      subtitle={t("page.showcaseDetail")}
      topic="展示"
      composeHref="/tongjie/showcase"
      emptyTitle="還沒有人展示學習成果"
      emptyHint="可以寫你這週怎麼訂正錯題，不必追求漂亮排版。"
    />
  );
}

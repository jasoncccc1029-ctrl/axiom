"use client";

import { TopicFeed } from "@/components/tongjie/TopicFeed";

export default function ShowcasePage() {
  return (
    <TopicFeed
      title="學習展示"
      subtitle="只放你真的做過的筆記、錯題整理或讀書紀錄。"
      topic="展示"
      composeHref="/tongjie/showcase"
      emptyTitle="還沒有人展示學習成果"
      emptyHint="可以寫你這週怎麼訂正錯題，不必追求漂亮排版。"
    />
  );
}

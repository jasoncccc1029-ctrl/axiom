"use client";

import { TopicFeed } from "@/components/tongjie/TopicFeed";

export default function ScoresPage() {
  return (
    <TopicFeed
      title="成績分享"
      subtitle="預設匿名。只留下你願意公開的級分，不會拿來排行。"
      topic="成績"
      anonymous
      composeHref="/tongjie/scores"
      emptyTitle="還沒有人分享成績"
      emptyHint="可以匿名寫下這次模考的級分，以及你接下來要補哪一塊。"
    />
  );
}

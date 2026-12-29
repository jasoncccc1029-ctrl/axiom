"use client";

import { TopicFeed } from "@/components/tongjie/TopicFeed";

export default function AnonymousPage() {
  return (
    <TopicFeed
      title="匿名角落"
      subtitle="公開場合不想具名時使用。檢舉成立後內容會被隱藏。"
      topic="匿名"
      anonymous
      composeHref="/tongjie/anon"
      emptyTitle="匿名角落還沒有貼文"
      emptyHint="可以匿名問不敢公開問的準備問題。請不要留下可識別身分的資料。"
    />
  );
}

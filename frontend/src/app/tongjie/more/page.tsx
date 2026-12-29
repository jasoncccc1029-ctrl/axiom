"use client";

import Link from "next/link";
import { PageHeader, LINE } from "@/components/tongjie/ui";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Axiom 首頁", hint: "教學、解題與學習總覽" },
  { href: "/tongjie/discuss", label: "討論", hint: "心得、進度、求助" },
  { href: "/tongjie/scores", label: "成績分享", hint: "預設匿名，不列入排行" },
  { href: "/tongjie/countdown", label: "倒數社群", hint: "依考前階段交流" },
  { href: "/tongjie/exam-talk", label: "考題討論", hint: "年度、科目、題號" },
  { href: "/tongjie/resources", label: "資源交換", hint: "只分享你有權提供的內容" },
  { href: "/tongjie/showcase", label: "學習展示", hint: "真實做過的紀錄" },
  { href: "/tongjie/quiz", label: "學測對戰", hint: "限時四選一，最後一題翻倍" },
  { href: "/tongjie/challenges", label: "每日挑戰", hint: "自編練習，不是官方試題" },
  { href: "/tongjie/arena", label: "解題擂台", hint: "只公開已確認的解法" },
  { href: "/tongjie/groups", label: "讀書會", hint: "自組讀書小組" },
  { href: "/tongjie/match", label: "讀書配對", hint: "需自行選擇公開" },
  { href: "/tongjie/polls", label: "投票", hint: "同學自己發起" },
  { href: "/tongjie/leaderboard", label: "本週排行", hint: "看挑戰、討論與計畫，不看分數" },
  { href: "/tongjie/anon", label: "匿名角落", hint: "可檢舉、可隱藏" },
  { href: "/tongjie/trending", label: "熱門", hint: "只依真實同學的互動排序" },
  { href: "/tongjie/intel", label: "社群整理", hint: "只根據目前看得到的貼文" },
  { href: "/tongjie/essays", label: "範文", hint: "既有範文頁" },
  { href: "/tongjie/plan", label: "今晚計畫", hint: "既有讀書計畫" },
  { href: "/tongjie/books", label: "書榜", hint: "依蝦皮已售排，可連去購買" },
  { href: "/tongjie/feedback", label: "意見回饋", hint: "哪裡不好用、想加什麼，都可以寫" },
  { href: "/tongjie/settings", label: "設定", hint: "外觀、帳號與學習工具" },
];

export default function MorePage() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title="更多" />
      <div>
        {LINKS.map((item) => (
          <Link key={item.href} href={item.href} className={cn("block border-b px-4 py-3.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.03]", LINE)}>
            <p className="text-[15px] font-semibold">{item.label}</p>
            <p className="mt-0.5 text-[13px] text-neutral-500">{item.hint}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

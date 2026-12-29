"use client";

import Link from "next/link";
import { PageHeader, LINE } from "@/components/tongjie/ui";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function MorePage() {
  const { t } = useI18n();
  const links = [
    { href: "/", label: t("more.axiomHome"), hint: t("more.axiomHomeHint") },
    { href: "/tongjie/discuss", label: t("nav.discuss"), hint: t("more.discussHint") },
    { href: "/tongjie/scores", label: t("more.scores"), hint: t("more.scoresHint") },
    { href: "/tongjie/countdown", label: t("more.countdown"), hint: t("more.countdownHint") },
    { href: "/tongjie/exam-talk", label: t("more.examTalk"), hint: t("more.examTalkHint") },
    { href: "/tongjie/resources", label: t("more.resources"), hint: t("more.resourcesHint") },
    { href: "/tongjie/showcase", label: t("more.showcase"), hint: t("more.showcaseHint") },
    { href: "/tongjie/quiz", label: t("settings.quiz"), hint: t("settings.quizHint") },
    { href: "/tongjie/challenges", label: t("more.challenges"), hint: t("more.challengesHint") },
    { href: "/tongjie/arena", label: t("more.arena"), hint: t("more.arenaHint") },
    { href: "/tongjie/groups", label: t("nav.groups"), hint: t("more.groupsHint") },
    { href: "/tongjie/match", label: t("more.match"), hint: t("more.matchHint") },
    { href: "/tongjie/polls", label: t("more.polls"), hint: t("more.pollsHint") },
    { href: "/tongjie/leaderboard", label: t("more.leaderboard"), hint: t("more.leaderboardHint") },
    { href: "/tongjie/anon", label: t("more.anon"), hint: t("more.anonHint") },
    { href: "/tongjie/trending", label: t("nav.trending"), hint: t("more.trendingHint") },
    { href: "/tongjie/intel", label: t("more.intel"), hint: t("more.intelHint") },
    { href: "/tongjie/essays", label: t("settings.essays"), hint: t("more.essaysHint") },
    { href: "/tongjie/plan", label: t("settings.plan"), hint: t("more.planHint") },
    { href: "/tongjie/books", label: t("nav.books"), hint: t("settings.booksHint") },
    { href: "/tongjie/feedback", label: t("settings.feedback"), hint: t("settings.feedbackHint") },
    { href: "/tongjie/settings", label: t("common.settings"), hint: t("more.settingsHint") },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.title")} />
      <div>
        {links.map((item) => (
          <Link key={item.href} href={item.href} className={cn("block border-b px-4 py-3.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.03]", LINE)}>
            <p className="text-[15px] font-semibold">{item.label}</p>
            <p className="mt-0.5 text-[13px] text-neutral-500">{item.hint}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

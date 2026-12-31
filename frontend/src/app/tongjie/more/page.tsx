"use client";

import Link from "next/link";
import {
  BookOpen,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  FileText,
  Flame,
  FolderOpen,
  GraduationCap,
  House,
  Library,
  Medal,
  MessageSquareText,
  NotebookPen,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, LINE } from "@/components/tongjie/ui";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type MoreItem = {
  href: string;
  labelKey: MessageKey;
  hintKey: MessageKey;
  icon: LucideIcon;
};

type MoreGroup = {
  titleKey: MessageKey;
  items: MoreItem[];
};

const GROUPS: MoreGroup[] = [
  {
    titleKey: "more.groupStudy",
    items: [
      { href: "/tongjie/exams", labelKey: "nav.examHall", hintKey: "more.examsHint", icon: GraduationCap },
      { href: "/tongjie/books", labelKey: "nav.books", hintKey: "settings.booksHint", icon: BookOpen },
      { href: "/tongjie/essays", labelKey: "settings.essays", hintKey: "more.essaysHint", icon: ScrollText },
      { href: "/tongjie/plan", labelKey: "settings.plan", hintKey: "more.planHint", icon: NotebookPen },
      { href: "/tongjie/resources", labelKey: "more.resources", hintKey: "more.resourcesHint", icon: FolderOpen },
    ],
  },
  {
    titleKey: "more.groupTogether",
    items: [
      { href: "/tongjie/discuss", labelKey: "nav.discuss", hintKey: "more.discussHint", icon: MessageSquareText },
      { href: "/tongjie/groups", labelKey: "nav.groups", hintKey: "more.groupsHint", icon: Users },
      { href: "/tongjie/countdown", labelKey: "more.countdown", hintKey: "more.countdownHint", icon: CalendarClock },
      { href: "/tongjie/exam-talk", labelKey: "more.examTalk", hintKey: "more.examTalkHint", icon: FileText },
      { href: "/tongjie/match", labelKey: "more.match", hintKey: "more.matchHint", icon: Users },
    ],
  },
  {
    titleKey: "more.groupPractice",
    items: [
      { href: "/tongjie/quiz", labelKey: "settings.quiz", hintKey: "settings.quizHint", icon: Swords },
      { href: "/tongjie/challenges", labelKey: "more.challenges", hintKey: "more.challengesHint", icon: Target },
      { href: "/tongjie/arena", labelKey: "more.arena", hintKey: "more.arenaHint", icon: Trophy },
    ],
  },
  {
    titleKey: "more.groupCommunity",
    items: [
      { href: "/tongjie/trending", labelKey: "nav.trending", hintKey: "more.trendingHint", icon: Flame },
      { href: "/tongjie/scores", labelKey: "more.scores", hintKey: "more.scoresHint", icon: Medal },
      { href: "/tongjie/showcase", labelKey: "more.showcase", hintKey: "more.showcaseHint", icon: Sparkles },
      { href: "/tongjie/polls", labelKey: "more.polls", hintKey: "more.pollsHint", icon: Vote },
      { href: "/tongjie/leaderboard", labelKey: "more.leaderboard", hintKey: "more.leaderboardHint", icon: Medal },
      { href: "/tongjie/anon", labelKey: "more.anon", hintKey: "more.anonHint", icon: Shield },
      { href: "/tongjie/intel", labelKey: "more.intel", hintKey: "more.intelHint", icon: Library },
    ],
  },
  {
    titleKey: "more.groupOther",
    items: [
      { href: "/", labelKey: "more.axiomHome", hintKey: "more.axiomHomeHint", icon: House },
      { href: "/tongjie/feedback", labelKey: "settings.feedback", hintKey: "settings.feedbackHint", icon: ClipboardList },
      { href: "/tongjie/settings", labelKey: "common.settings", hintKey: "more.settingsHint", icon: Settings },
    ],
  },
];

export default function MorePage() {
  const { t } = useI18n();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.title")} subtitle={t("more.lead")} />
      <div className="space-y-6 px-4 py-4 pb-8">
        {GROUPS.map((group) => (
          <section key={group.titleKey}>
            <h2 className="mb-2.5 px-1 text-[12px] font-semibold tracking-[0.08em] text-neutral-400">{t(group.titleKey)}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "tj-metal-shine tj-metal-shine-hover group flex items-center gap-3 rounded-2xl border bg-white px-3.5 py-3 transition duration-150",
                      "hover:-translate-y-px hover:border-black/[0.12] hover:shadow-[0_10px_24px_rgba(9,11,16,0.06)]",
                      "active:translate-y-0 dark:bg-white/[0.03] dark:hover:border-white/[0.16]",
                      LINE
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 transition group-hover:bg-neutral-950 group-hover:text-white dark:bg-white/[0.06] dark:text-neutral-200 dark:group-hover:bg-white dark:group-hover:text-neutral-950">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-semibold leading-5">{t(item.labelKey)}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] leading-5 text-neutral-500">{t(item.hintKey)}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-neutral-500" strokeWidth={1.8} />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

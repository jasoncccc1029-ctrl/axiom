"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Flame,
  FolderOpen,
  Home,
  LayoutGrid,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Plus,
  Search,
  Settings,
  Swords,
  Target,
  UserRound,
  Users,
} from "lucide-react";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { TongjieChromeProvider, useTongjieChrome } from "@/components/tongjie/chrome";
import { LINE } from "@/components/tongjie/ui";
import {
  communityStats,
  getCommunityHome,
  listThreadPosts,
  recommendedPosts,
  SUBJECTS,
  subjectActivity,
  trendingPosts,
  type CommunityPost,
  type ExamSnapshot,
} from "@/lib/community";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/tongjie", label: "首頁", icon: Home },
  { href: "/tongjie/search", label: "探索", icon: Search },
  { href: "/tongjie/discuss", label: "討論", icon: MessageSquareText },
  { href: "/tongjie/books", label: "書榜", icon: BookOpen },
  { href: "/tongjie/resources", label: "資源", icon: FolderOpen },
  { href: "/tongjie/exams", label: "考場", icon: Swords },
  { href: "/tongjie/groups", label: "讀書會", icon: Users },
  { href: "/tongjie/quiz", label: "對戰", icon: Swords },
  { href: "/tongjie/challenges", label: "挑戰", icon: Target },
  { href: "/tongjie/trending", label: "熱門", icon: Flame },
  { href: "/tongjie/more", label: "更多", icon: LayoutGrid },
  { href: "/tongjie/me", label: "個人", icon: UserRound },
  { href: "/tongjie/settings", label: "設定", icon: Settings },
];

const PRIMARY_NAV = new Set(["/tongjie", "/tongjie/search", "/tongjie/discuss", "/tongjie/books", "/tongjie/more", "/tongjie/me"]);

const MOBILE_NAV = [
  { href: "/tongjie", label: "首頁", icon: Home },
  { href: "/tongjie/search", label: "探索", icon: Search },
  { href: "/tongjie/discuss", label: "討論", icon: MessageSquareText },
  { href: "/tongjie/me", label: "個人", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/tongjie") return pathname === "/tongjie";
  if (href === "/tongjie/me") return pathname === "/tongjie/me" || pathname.startsWith("/tongjie/u/");
  return pathname.startsWith(href);
}

export function TongjieShell({ children }: { children: React.ReactNode }) {
  return (
    <TongjieChromeProvider>
      <TongjieShellInner>{children}</TongjieShellInner>
    </TongjieChromeProvider>
  );
}

function TongjieShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { navCollapsed, railCollapsed, toggleNav, toggleRail } = useTongjieChrome();
  const showLabels = !navCollapsed;
  const navItems = showLabels ? NAV : NAV.filter((item) => PRIMARY_NAV.has(item.href));
  const onPrimary = NAV.some((item) => PRIMARY_NAV.has(item.href) && isActive(pathname, item.href));

  return (
    <div className="tj fixed inset-0 z-40 overflow-hidden text-neutral-950 dark:text-neutral-50">
      <div className="flex h-full">
        <aside
          className={cn(
            "tj-noscroll hidden min-h-0 shrink-0 flex-col overflow-y-auto py-4 transition-[width,padding] duration-200 md:flex",
            showLabels ? "w-[248px] px-3" : "w-[72px] items-center px-2"
          )}
        >
          <Link
            href="/tongjie"
            className={cn(
              "mb-5 flex items-center rounded-xl py-1 transition hover:bg-neutral-100/80 active:scale-[0.98] dark:hover:bg-white/[0.05]",
              showLabels ? "gap-2.5 px-2" : "h-11 w-11 justify-center"
            )}
            aria-label="Axiom community"
          >
            <AxiomMark size={28} />
            {showLabels ? (
              <span className="min-w-0">
                <span className="block whitespace-nowrap text-[14px] font-semibold leading-5">Axiom community</span>
              </span>
            ) : null}
          </Link>
          <nav className={cn("flex flex-1 flex-col gap-1", showLabels ? "" : "items-center")}>
            {navItems.map((item) => {
              const active = isActive(pathname, item.href) || (!showLabels && item.href === "/tongjie/more" && !onPrimary);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-xl text-[15px] transition duration-150 active:scale-[0.98]",
                    showLabels ? "w-full gap-3 px-3" : "w-11 justify-center",
                    active
                      ? "bg-neutral-100 font-semibold text-neutral-950 dark:bg-white/[0.08] dark:text-white"
                      : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  )}
                >
                  <Icon className="h-[22px] w-[22px] shrink-0" strokeWidth={active ? 2.2 : 1.75} />
                  {showLabels ? <span>{item.label}</span> : null}
                </Link>
              );
            })}
          </nav>
          <div className={cn("mt-3 flex flex-col gap-1", showLabels ? "" : "items-center")}>
            <Link
              href="/"
              title="Axiom"
              aria-label="Axiom"
              className={cn(
                "flex h-11 items-center rounded-xl text-[14px] text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white",
                showLabels ? "w-full gap-3 px-3" : "w-11 justify-center"
              )}
            >
              <AxiomMark size={20} />
              {showLabels ? <span>Axiom</span> : null}
            </Link>
            <button
              type="button"
              onClick={toggleNav}
              aria-expanded={!navCollapsed}
              aria-label={navCollapsed ? "展開導覽" : "收合導覽"}
              title={navCollapsed ? "展開" : "收合"}
              className={cn(
                "flex h-11 items-center rounded-xl text-[13px] text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white",
                showLabels ? "w-full gap-3 px-3" : "w-11 justify-center"
              )}
            >
              {navCollapsed ? <PanelLeftOpen className="h-5 w-5" strokeWidth={1.75} /> : <PanelLeftClose className="h-5 w-5" strokeWidth={1.75} />}
              {showLabels ? <span>收合</span> : null}
            </button>
            <Link
              href="/tongjie?compose=1"
              aria-label="發文"
              title="發文"
              className={cn(
                "mt-2 flex items-center justify-center rounded-full bg-neutral-950 text-white transition hover:bg-neutral-800 active:scale-95 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200",
                showLabels ? "h-11 w-full gap-2 text-[15px] font-semibold" : "h-12 w-12"
              )}
            >
              {showLabels ? <PenLine className="h-5 w-5" strokeWidth={2} /> : <Plus className="h-6 w-6" strokeWidth={2.2} />}
              {showLabels ? <span>發文</span> : null}
            </Link>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 justify-center">
          <main
            className={cn(
              "tj-fade flex min-h-0 w-full max-w-[880px] flex-1 flex-col overflow-hidden pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0"
            )}
          >
            {children}
          </main>
        </div>

        {railCollapsed ? null : <RightRail />}
      </div>

      {railCollapsed ? (
        <button
          type="button"
          onClick={toggleRail}
          aria-expanded={false}
          aria-label="展開熱門"
          title="展開熱門"
          className="fixed right-4 top-4 z-50 hidden h-10 w-10 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white lg:flex"
        >
          <PanelRightOpen className="h-5 w-5" strokeWidth={1.75} />
        </button>
      ) : null}

      <nav
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex border-t bg-white/95 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-[18px] dark:bg-[#0b0d10]/95 md:hidden",
          LINE
        )}
      >
        {MOBILE_NAV.slice(0, 2).map((item) => (
          <MobileItem key={item.href} item={item} pathname={pathname} />
        ))}
        <Link
          href="/tongjie?compose=1"
          className="flex flex-1 flex-col items-center gap-0.5 py-0.5 text-[11px] font-medium text-neutral-500 transition active:scale-95"
        >
          <span className="flex h-8 w-11 items-center justify-center rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          發文
        </Link>
        {MOBILE_NAV.slice(2).map((item) => (
          <MobileItem key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>
    </div>
  );
}

function MobileItem({
  item,
  pathname,
}: {
  item: (typeof MOBILE_NAV)[number];
  pathname: string;
}) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-0.5 py-0.5 text-[11px] font-medium transition-colors active:scale-95",
        active ? "text-neutral-950 dark:text-white" : "text-neutral-500"
      )}
    >
      <span className="flex h-8 w-14 items-center justify-center">
        <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.75} />
      </span>
      {item.label}
    </Link>
  );
}

function RightRail() {
  const { toggleRail } = useTongjieChrome();
  const [exam, setExam] = useState<ExamSnapshot | null>(null);
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    void getCommunityHome()
      .then((home) => setExam(home.exam))
      .catch(() => setExam(null));
    void listThreadPosts({})
      .then((rows) => {
        setPosts(rows);
        setError(false);
      })
      .catch(() => {
        setPosts([]);
        setError(true);
      });
  }, []);

  const trending = useMemo(() => (posts ? trendingPosts(posts.filter((post) => post.like_count + post.comment_count > 0), 5) : []), [posts]);
  const subjects = useMemo(() => (posts ? subjectActivity(posts) : []), [posts]);
  const stats = useMemo(() => (posts ? communityStats(posts) : null), [posts]);
  const recommended = useMemo(() => (posts ? recommendedPosts(posts, 4) : []), [posts]);
  const popularSubjects = subjects.length > 0 ? subjects : SUBJECTS.map((subject) => ({ subject, count: 0 }));

  return (
    <aside className="tj-noscroll hidden w-[320px] shrink-0 overflow-y-auto px-5 py-5 lg:block">
      <div className="mb-3 flex items-center justify-end">
        <button
          type="button"
          onClick={toggleRail}
          aria-expanded={true}
          aria-label="收合熱門"
          title="收合"
          className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[13px] text-neutral-500 transition hover:bg-neutral-50 hover:text-neutral-900 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <PanelRightClose className="h-4 w-4" strokeWidth={1.75} />
          收合
        </button>
      </div>
      {exam ? (
        <section className={cn("rounded-2xl border px-4 py-4", LINE)}>
          <p className="text-[12px] font-medium text-neutral-500">116 學測倒數</p>
          <p className="mt-1 text-[28px] font-semibold tabular-nums tracking-tight">
            {exam.phase === "before" ? exam.days_left : exam.phase === "during" ? "考試中" : "已結束"}
            {exam.phase === "before" ? <span className="ml-1 text-[14px] font-normal text-neutral-500">天</span> : null}
          </p>
          <p className="mt-2 text-[12.5px] leading-5 text-neutral-500">1/22–1/24</p>
        </section>
      ) : null}

      <RailSection title="熱門討論" href="/tongjie/trending">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">載入中…</p> : null}
        {posts && trending.length === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">
            {error ? "目前讀不到討論資料。" : "還沒有出現有互動的討論。"}
          </p>
        ) : null}
        {trending.map((post) => (
          <Link key={post.id} href={`/tongjie/p/${post.id}`} className="block rounded-xl px-1 py-2.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.04]">
            <p className="line-clamp-2 text-[14px] font-medium leading-5">{post.title || post.body}</p>
            <p className="mt-1 text-[12px] tabular-nums text-neutral-500">
              {post.board}，{post.like_count} 有用，{post.comment_count} 則回覆
            </p>
          </Link>
        ))}
      </RailSection>

      <RailSection title="熱門科目" href="/tongjie/search">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">載入中…</p> : null}
        {posts && subjects.length === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">還沒有科目討論可以統計。</p>
        ) : null}
        {posts && subjects.length > 0
          ? popularSubjects.slice(0, 6).map((item) => (
              <Link
                key={item.subject}
                href={`/tongjie?board=${encodeURIComponent(item.subject)}`}
                className="flex items-center justify-between rounded-xl px-1 py-2 text-[14px] transition hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
              >
                <span>{item.subject}</span>
                <span className="tabular-nums text-neutral-500">{item.count} 則</span>
              </Link>
            ))
          : null}
      </RailSection>

      <RailSection title="社群動態">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">載入中…</p> : null}
        {stats && stats.posts === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">
            {error ? "目前讀不到社群資料。" : "還沒有貼文，所以沒有可顯示的動態。"}
          </p>
        ) : null}
        {stats && stats.posts > 0 ? (
          <dl className="grid grid-cols-2 gap-2 px-1 py-2">
            <Stat label="貼文" value={stats.posts} />
            <Stat label="作者" value={stats.authors} />
            <Stat label="有用" value={stats.likes} />
            <Stat label="回覆" value={stats.comments} />
          </dl>
        ) : null}
      </RailSection>

      <RailSection title="推薦討論" href="/tongjie">
        {posts === null ? <p className="px-1 py-3 text-[13px] text-neutral-500">載入中…</p> : null}
        {posts && recommended.length === 0 ? (
          <p className="px-1 py-3 text-[13px] leading-6 text-neutral-500">還沒有可以推薦的討論。</p>
        ) : null}
        {recommended.map((post) => (
          <Link key={post.id} href={`/tongjie/p/${post.id}`} className="block rounded-xl px-1 py-2.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.04]">
            <p className="line-clamp-2 text-[14px] font-medium leading-5">{post.title || post.body}</p>
            <p className="mt-1 text-[12px] text-neutral-500">
              {post.author_name}
              {post.editorial || post.demo ? " · 示意" : ""} · {post.board}
            </p>
          </Link>
        ))}
      </RailSection>

      <p className="mt-5 px-1 text-[12px] leading-5 text-neutral-400">
        Axiom community 不是大考中心官方。標「示意」的是示範帳號與示範討論，不是真實學生。書榜評分與本週排行只統計真實同學。
      </p>
    </aside>
  );
}

function RailSection({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className={cn("mt-4 rounded-2xl border px-3 py-3", LINE)}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {href ? (
          <Link href={href} className="text-[12.5px] text-neutral-500 transition hover:text-accent-600">
            查看
          </Link>
        ) : null}
      </div>
      <div className="mt-1">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-neutral-50 px-3 py-2.5 dark:bg-white/[0.04]">
      <dt className="text-[12px] text-neutral-500">{label}</dt>
      <dd className="mt-0.5 text-[18px] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

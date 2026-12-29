"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, SearchX, X } from "lucide-react";
import { HoldEnlargeBookLink } from "@/components/tongjie/HoldEnlargeBookLink";
import { PostRow } from "@/components/tongjie/PostRow";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { EmptyState, FIELD, GLASS, HeaderCollapseButton, LINE, PostSkeleton, SectionLabel, StickyHeader } from "@/components/tongjie/ui";
import { useTongjieChrome } from "@/components/tongjie/chrome";
import { listBooks, listThreadPosts, toggleLike, topSoldBooks, type Book, type CommunityPost } from "@/lib/community";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const { headerCollapsed } = useTongjieChrome();

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const text = q.trim();
      void listThreadPosts(text ? { q: text } : {})
        .then(setPosts)
        .catch(() => setPosts([]))
        .finally(() => setLoaded(true));
      void listBooks().then((rows) => {
        const needle = text.toLowerCase();
        setBooks(
          needle
            ? rows.filter((book) => `${book.title} ${book.publisher} ${book.subject} ${book.audience ?? ""}`.toLowerCase().includes(needle))
            : topSoldBooks(rows, 8)
        );
      });
    }, 180);
    return () => window.clearTimeout(handle);
  }, [q]);

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie/search");
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  const searching = q.trim().length > 0;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <StickyHeader className={cn("px-4", headerCollapsed ? "py-2.5" : "py-3", LINE, GLASS)}>
        <div className={cn("flex items-center justify-between", !headerCollapsed && "mb-2")}>
          <h1 className="text-[19px] font-semibold tracking-tight">{t("nav.explore")}</h1>
          <div className="flex items-center">
            <HeaderCollapseButton />
            <Link
              href="/"
              aria-label={t("nav.axiomHome")}
              title={t("nav.axiomHome")}
              className="flex h-9 w-9 items-center justify-center rounded-full transition duration-150 hover:bg-neutral-100 active:scale-90 dark:hover:bg-white/[0.07] md:hidden"
            >
              <AxiomMark size={22} />
            </Link>
          </div>
        </div>
        {!headerCollapsed ? (
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-neutral-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("search.placeholder")}
              className={cn(FIELD, "pl-11 pr-10")}
            />
            {q ? (
              <button
                type="button"
                aria-label="清除"
                onClick={() => setQ("")}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-neutral-400 transition hover:bg-black/5 active:scale-90 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        ) : null}
      </StickyHeader>
      {!searching ? (
        <section className={cn("border-b px-4 py-4", LINE)}>
          <p className="text-[13px] font-semibold tracking-wide text-neutral-500">學習工具</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { href: "/tongjie/books", label: "書榜" },
              { href: "/tongjie/essays", label: "範文" },
              { href: "/tongjie/exams", label: t("nav.examHall") },
              { href: "/tongjie/plan", label: "今晚計畫" },
              { href: "/tongjie/quiz", label: "學測對戰" },
              { href: "/tongjie/feedback", label: "意見回饋" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "tj-metal-shine rounded-2xl border px-3.5 py-3 text-[14px] font-medium transition hover:bg-neutral-50 active:scale-[0.98] dark:hover:bg-white/[0.04]",
                  LINE
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {books.length > 0 ? (
        <section className={cn("border-b pb-4", LINE)}>
          <SectionLabel>{searching ? "書" : "書榜前幾名"}</SectionLabel>
          <div className="tj-noscroll flex gap-3.5 overflow-x-auto px-4 pb-1 pt-1">
            {books.slice(0, 8).map((book) => (
              <HoldEnlargeBookLink key={book.id} book={book} />
            ))}
          </div>
        </section>
      ) : null}
      {!loaded ? <PostSkeleton count={3} /> : null}
      {loaded && posts.length > 0 ? <SectionLabel className="pb-1">{searching ? "討論" : "最新討論"}</SectionLabel> : null}
      {posts.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
      ))}
      {loaded && searching && posts.length === 0 && books.length === 0 ? (
        <EmptyState icon={SearchX} title="沒有找到符合的內容" hint="換個關鍵字，例如科目名、書名，或你卡住的那一步。" />
      ) : null}
    </div>
  );
}

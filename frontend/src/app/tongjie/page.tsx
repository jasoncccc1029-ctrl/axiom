"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, MessageSquareText, SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Composer } from "@/components/tongjie/Composer";
import { PostRow } from "@/components/tongjie/PostRow";
import { CommunityBrand } from "@/components/tongjie/CommunityBrand";
import { Chip, ChipRow, EmptyState, GLASS, LINE, PostSkeleton, StickyHeader, Tabs, ThemeIconButton, btn } from "@/components/tongjie/ui";
import { AxiomLoader } from "@/components/ui/AxiomLoader";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { listThreadPosts, readSessionJson, SUBJECTS, toggleLike, writeSessionJson, type CommunityPost } from "@/lib/community";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

function Feed() {
  const { user } = useAuth();
  const { t } = useI18n();
  const tabs = [
    { id: "", label: t("feed.forYou") },
    { id: "checkin", label: t("feed.checkin") },
    { id: "question", label: t("feed.question") },
    { id: "advice", label: t("feed.advice") },
  ];
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState("");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreTimer = useRef<number | null>(null);
  const compose = params.get("compose") === "1";
  const board = params.get("board") || "";
  const [filtersOpen, setFiltersOpen] = useState(false);
  const tabLabel = tabs.find((item) => item.id === tab)?.label || t("feed.forYou");

  const load = useCallback(async () => {
    if (loadMoreTimer.current != null) {
      window.clearTimeout(loadMoreTimer.current);
      loadMoreTimer.current = null;
    }
    setLoadingMore(false);
    setError(null);
    try {
      const rows = await listThreadPosts({ ...(tab ? { kind: tab } : {}), ...(board ? { board } : {}) });
      setPosts(rows);
      if (!tab && !board) writeSessionJson("axiom_feed_v1", rows);
      setVisible(PAGE_SIZE);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("feed.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [tab, board, t]);

  useEffect(() => {
    if (tab || board) {
      setLoading(true);
      return;
    }
    const cached = readSessionJson<CommunityPost[]>("axiom_feed_v1");
    if (cached && cached.length > 0) {
      setPosts(cached);
      setLoading(false);
    }
  }, [tab, board]);

  useEffect(() => {
    void load();
    return () => {
      if (loadMoreTimer.current != null) window.clearTimeout(loadMoreTimer.current);
    };
  }, [load]);

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie");
      return;
    }
    try {
      const next = await toggleLike(post.id);
      setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
    } catch {
      setError(t("feed.likeFailed"));
    }
  }

  function pickBoard(name: string) {
    const query = new URLSearchParams(params.toString());
    query.delete("compose");
    if (name) query.set("board", name);
    else query.delete("board");
    const qs = query.toString();
    router.replace(qs ? `/tongjie?${qs}` : "/tongjie");
  }

  const shown = useMemo(() => posts.slice(0, visible), [posts, visible]);

  return (
    <div>
      <StickyHeader className={cn(LINE, GLASS)}>
        <div className="flex items-center gap-3 px-4 py-1.5 md:px-6">
          <CommunityBrand />
          <h1 className="sr-only">{tabLabel}</h1>
          <Tabs items={tabs} value={tab} onChange={setTab} compact scroll className="hidden min-w-0 flex-1 md:flex" />
          <div className="ml-auto flex items-center">
            <ThemeIconButton />
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-label={filtersOpen ? t("feed.collapseFilter") : t("feed.expandFilter")}
              title={t("common.subject")}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition duration-150 hover:bg-neutral-100 active:scale-90 dark:hover:bg-white/[0.07]",
                filtersOpen ? "text-neutral-950 dark:text-white" : "text-neutral-600 dark:text-neutral-300"
              )}
            >
              <SlidersHorizontal className="h-[17px] w-[17px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>
        <Tabs items={tabs} value={tab} onChange={setTab} compact className="md:hidden" />
        {filtersOpen ? (
          <ChipRow className="py-2">
            {["", ...SUBJECTS].map((name) => (
              <Chip key={name || "all-subjects"} active={board === name} onClick={() => pickBoard(name)}>
                {name || t("common.allSubjects")}
              </Chip>
            ))}
          </ChipRow>
        ) : board ? (
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="px-4 pb-2 text-left text-[12.5px] text-neutral-500 transition hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            {t("feed.subjectFilter", { board })}
          </button>
        ) : null}
      </StickyHeader>

      {loading && posts.length === 0 ? <PostSkeleton /> : null}
      {error ? <p className="px-4 py-6 text-[14px] text-red-600 dark:text-red-400">{error}</p> : null}
      {board && !loading && !error ? (
        <div className={cn("flex items-center justify-between gap-3 border-b bg-accent-500/[0.05] px-4 py-2.5 text-[13px] text-neutral-600 dark:bg-accent-400/[0.06] dark:text-neutral-300", LINE)}>
          <p>{t("feed.onlyBoard", { board })}</p>
          <button
            type="button"
            onClick={() => pickBoard("")}
            aria-label={t("feed.clearBoard")}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-black/5 active:scale-90 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      {!loading && !error && posts.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={board ? t("feed.emptyBoard", { board }) : t("feed.empty")}
          hint={board ? t("feed.emptyBoardHint") : t("feed.emptyHint")}
          action={
            <Link href="/tongjie?compose=1" className={btn("accent", "md")}>
              {t("feed.firstPost")}
            </Link>
          }
        />
      ) : null}
      {shown.map((post) => (
        <PostRow key={post.id} post={post} onLike={like} />
      ))}
      {visible < posts.length ? (
        <div className="px-4 py-6">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => {
              if (loadingMore) return;
              setLoadingMore(true);
              loadMoreTimer.current = window.setTimeout(() => {
                setVisible((count) => count + PAGE_SIZE);
                setLoadingMore(false);
                loadMoreTimer.current = null;
              }, 280);
            }}
            className="tj-load-more group flex w-full items-center gap-3 rounded-2xl px-1 py-1 text-left transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950/15 disabled:cursor-wait dark:focus-visible:ring-white/20"
          >
            <span className="h-px flex-1 bg-black/[0.08] dark:bg-white/[0.1]" />
            <span className="inline-flex h-11 items-center gap-2 rounded-full border border-black/[0.08] bg-white px-4 text-[14px] font-semibold text-neutral-800 shadow-[0_1px_0_rgba(9,11,16,0.03)] transition duration-150 group-hover:-translate-y-0.5 group-hover:border-black/[0.12] group-hover:shadow-[0_10px_24px_rgba(9,11,16,0.08)] group-active:translate-y-0 group-active:scale-[0.98] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-neutral-100 dark:group-hover:border-white/[0.16]">
              {loadingMore ? (
                <AxiomLoader compact label={t("common.loading")} />
              ) : (
                <ChevronDown className="tj-load-more-icon h-4 w-4 text-neutral-500 transition duration-150 group-hover:translate-y-0.5 dark:text-neutral-300" strokeWidth={1.9} />
              )}
              <span>{loadingMore ? t("common.loading") : t("feed.loadMore")}</span>
              <span className="text-[12.5px] font-medium tabular-nums text-neutral-400">
                {t("feed.remaining", { count: posts.length - visible })}
              </span>
            </span>
            <span className="h-px flex-1 bg-black/[0.08] dark:bg-white/[0.1]" />
          </button>
        </div>
      ) : null}

      <Composer open={compose} onClose={() => router.replace("/tongjie")} onPosted={() => void load()} />
    </div>
  );
}

export default function TongjieHomePage() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <Suspense fallback={<PostSkeleton />}>
        <Feed />
      </Suspense>
    </div>
  );
}

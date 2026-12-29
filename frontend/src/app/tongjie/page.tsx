"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquareText, SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Composer } from "@/components/tongjie/Composer";
import { PostRow } from "@/components/tongjie/PostRow";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { Chip, ChipRow, EmptyState, GLASS, LINE, PostSkeleton, StickyHeader, Tabs, ThemeIconButton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { listThreadPosts, SUBJECTS, toggleLike, type CommunityPost } from "@/lib/community";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "", label: "為你" },
  { id: "checkin", label: "打卡" },
  { id: "question", label: "提問" },
  { id: "advice", label: "學長姐" },
];

const PAGE_SIZE = 20;

function Feed() {
  const { user } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState("");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const compose = params.get("compose") === "1";
  const board = params.get("board") || "";
  const [filtersOpen, setFiltersOpen] = useState(false);
  const tabLabel = TABS.find((item) => item.id === tab)?.label || "為你";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(await listThreadPosts({ ...(tab ? { kind: tab } : {}), ...(board ? { board } : {}) }));
      setVisible(PAGE_SIZE);
    } catch (err) {
      setError(err instanceof Error ? err.message : "載入失敗");
    } finally {
      setLoading(false);
    }
  }, [tab, board]);

  useEffect(() => {
    void load();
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
      setError("沒有標成有用");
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
          <Link href="/tongjie" className="flex items-center gap-2 md:hidden">
            <AxiomMark size={24} />
            <span className="text-[16px] font-semibold">Axiom community</span>
          </Link>
          <h1 className="sr-only">{tabLabel}</h1>
          <Tabs items={TABS} value={tab} onChange={setTab} compact scroll className="hidden min-w-0 flex-1 md:flex" />
          <div className="ml-auto flex items-center">
            <ThemeIconButton />
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-label={filtersOpen ? "收合科目篩選" : "展開科目篩選"}
              title="科目"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition duration-150 hover:bg-neutral-100 active:scale-90 dark:hover:bg-white/[0.07]",
                filtersOpen ? "text-neutral-950 dark:text-white" : "text-neutral-600 dark:text-neutral-300"
              )}
            >
              <SlidersHorizontal className="h-[17px] w-[17px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>
        <Tabs items={TABS} value={tab} onChange={setTab} compact className="md:hidden" />
        {filtersOpen ? (
          <ChipRow className="py-2">
            {["", ...SUBJECTS].map((name) => (
              <Chip key={name || "all-subjects"} active={board === name} onClick={() => pickBoard(name)}>
                {name || "全部科目"}
              </Chip>
            ))}
          </ChipRow>
        ) : board ? (
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="px-4 pb-2 text-left text-[12.5px] text-neutral-500 transition hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            {`科目 · ${board}`}
          </button>
        ) : null}
      </StickyHeader>

      {loading && posts.length === 0 ? <PostSkeleton /> : null}
      {error ? <p className="px-4 py-6 text-[14px] text-red-600 dark:text-red-400">{error}</p> : null}
      {board && !loading && !error ? (
        <div className={cn("flex items-center justify-between gap-3 border-b bg-accent-500/[0.05] px-4 py-2.5 text-[13px] text-neutral-600 dark:bg-accent-400/[0.06] dark:text-neutral-300", LINE)}>
          <p>只看{board}。</p>
          <button
            type="button"
            onClick={() => pickBoard("")}
            aria-label="清除科目篩選"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-black/5 active:scale-90 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      {!loading && !error && posts.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={board ? `${board}這個分類還沒有貼文` : "這個分類還沒有貼文"}
          hint={board ? "先寫你今晚做到哪一題。" : "換個分類看看，或自己先發一則。"}
          action={
            <Link href="/tongjie?compose=1" className={btn("accent", "md")}>
              發第一則
            </Link>
          }
        />
      ) : null}
      {shown.map((post) => (
        <PostRow key={post.id} post={post} onLike={like} />
      ))}
      {visible < posts.length ? (
        <div className="px-4 py-5 text-center">
          <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className={btn("soft", "md")}>
            載入更多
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

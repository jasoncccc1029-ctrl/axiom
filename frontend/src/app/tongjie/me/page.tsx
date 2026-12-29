"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, UserRound } from "lucide-react";
import { Avatar } from "@/components/tongjie/Avatar";
import { PostRow } from "@/components/tongjie/PostRow";
import { EmptyState, LINE, PageHeader, PostSkeleton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { listThreadPosts, toggleLike, type CommunityPost } from "@/lib/community";
import { listBookmarkPosts } from "@/lib/cohort";
import { listBookmarks } from "@/lib/tongjie-bookmarks";
import { cn } from "@/lib/utils";

export default function MePage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<"mine" | "saved">("mine");

  useEffect(() => {
    setSavedIds(listBookmarks());
    void listThreadPosts({})
      .then(setPosts)
      .catch(() => setPosts([]))
      .finally(() => setLoaded(true));
    if (user) {
      void listBookmarkPosts()
        .then((rows) => setSavedIds(rows.map((post) => post.id)))
        .catch(() => undefined);
    }
  }, [user]);

  const mine = useMemo(() => (user ? posts.filter((post) => post.mine || post.author_id === user.id) : []), [posts, user]);
  const saved = useMemo(() => {
    const order = new Map(savedIds.map((id, index) => [id, index]));
    return posts.filter((post) => order.has(post.id)).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }, [posts, savedIds]);
  const handle = mine.find((post) => post.author_handle)?.author_handle;

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie/me");
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  const shown = tab === "mine" ? mine : saved;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("nav.me")} subtitle={user ? user.name : t("page.meSubtitle")} />
      <section className={cn("border-b px-4 py-5", LINE)}>
        {authLoading ? <p className="text-[14px] text-neutral-500">載入帳號…</p> : null}
        {!authLoading && !user ? (
          <div>
            <p className="text-[15px] leading-6 text-neutral-600 dark:text-neutral-300">登入後才能對上你的貼文。收藏仍存在這台裝置。</p>
            <Link href="/login?next=/tongjie/me" className={btn("accent", "md", "mt-4")}>
              登入
            </Link>
          </div>
        ) : null}
        {user ? (
          <div className="flex items-center gap-3">
            <Avatar name={user.name} hue={220} size={56} />
            <div className="min-w-0">
              <h2 className="truncate text-[20px] font-semibold tracking-tight">{user.name}</h2>
              <p className="text-[13px] text-neutral-500">{user.email}</p>
              {handle ? (
                <Link href={`/tongjie/u/${handle}`} className="mt-1 inline-block text-[13px] text-accent-600 hover:underline">
                  公開頁 {handle}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/tongjie/books" className={btn("soft", "sm")}>
            書榜
          </Link>
          <Link href="/tongjie/more" className={btn("soft", "sm")}>
            更多
          </Link>
          <Link href="/tongjie/settings" className={btn("soft", "sm")}>
            設定
          </Link>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("mine")}
            className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-medium", tab === "mine" ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06]")}
          >
            我的貼文
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedIds(listBookmarks());
              setTab("saved");
            }}
            className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-medium", tab === "saved" ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06]")}
          >
            收藏
          </button>
        </div>
      </section>
      {!loaded ? <PostSkeleton count={3} /> : null}
      {loaded && shown.length === 0 ? (
        <EmptyState
          icon={tab === "saved" ? Bookmark : UserRound}
          title={tab === "saved" ? "還沒有收藏" : user ? "你還沒有貼文" : "登入後才看得到自己的貼文"}
          hint={tab === "saved" ? "在貼文右下角按收藏，就會出現在這裡。" : "發一則提問或打卡，個人頁就會開始累積。"}
          action={
            tab === "mine" ? (
              <Link href="/tongjie?compose=1" className={btn("accent", "md")}>
                發文
              </Link>
            ) : null
          }
        />
      ) : null}
      {shown.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
      ))}
    </div>
  );
}

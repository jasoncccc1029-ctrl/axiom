"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bookmark, UserRound } from "lucide-react";
import { Avatar } from "@/components/tongjie/Avatar";
import { PostRow } from "@/components/tongjie/PostRow";
import { ProfileEditor } from "@/components/tongjie/ProfileEditor";
import { Button, EmptyState, LINE, PageHeader, PostSkeleton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { listMyPosts, listPostsByIds, toggleLike, type CommunityPost } from "@/lib/community";
import { getCohortMe, listBookmarkPosts, type CohortProfile } from "@/lib/cohort";
import { listBookmarks } from "@/lib/tongjie-bookmarks";
import { cn } from "@/lib/utils";

export default function MePage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [mine, setMine] = useState<CommunityPost[]>([]);
  const [saved, setSaved] = useState<CommunityPost[]>([]);
  const [profile, setProfile] = useState<CohortProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<"mine" | "saved">("mine");
  const userId = user?.id;

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setLoaded(false);
    setError(null);
    const load = userId
      ? Promise.all([listMyPosts(), listBookmarkPosts(), getCohortMe()])
      : listPostsByIds(listBookmarks()).then((rows) => [[] as CommunityPost[], rows, null] as const);
    load
      .then(([own, kept, me]) => {
        if (!active) return;
        setMine(own);
        setSaved(kept);
        setProfile(me);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "載入失敗");
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [userId, authLoading, attempt]);

  const handle = profile?.handle;
  const about = [profile?.grade, profile?.city].filter(Boolean).join(" · ");

  function update(id: number, patch: Partial<CommunityPost>) {
    const apply = (rows: CommunityPost[]) => rows.map((item) => (item.id === id ? { ...item, ...patch } : item));
    setMine(apply);
    setSaved(apply);
  }

  function drop(id: number) {
    setMine((rows) => rows.filter((item) => item.id !== id));
    setSaved((rows) => rows.filter((item) => item.id !== id));
  }

  function profileSaved(next: CohortProfile) {
    setProfile(next);
    const apply = (rows: CommunityPost[]) =>
      rows.map((item) =>
        item.mine ? { ...item, author_name: next.name, author_grade: next.grade, author_city: next.city } : item
      );
    setMine(apply);
    setSaved(apply);
  }

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie/me");
      return;
    }
    const next = await toggleLike(post.id);
    update(post.id, next);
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
            <Avatar name={user.name} hue={profile?.hue ?? 220} size={56} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[20px] font-semibold tracking-tight">{user.name}</h2>
              <p className="truncate text-[13px] text-neutral-500">{user.email}</p>
              {about ? <p className="text-[13px] text-neutral-500">{about}</p> : null}
              {handle ? (
                <Link href={`/tongjie/u/${handle}`} className="mt-1 inline-block text-[13px] text-accent-600 hover:underline">
                  公開頁 {handle}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
        {user && profile?.bio ? (
          <p className="mt-3 max-w-md break-words text-[15px] leading-[1.7] text-neutral-700 dark:text-neutral-300">{profile.bio}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {user && profile ? (
            <Button variant="primary" size="sm" onClick={() => setEditing(true)}>
              編輯個人檔案
            </Button>
          ) : null}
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
              setTab("saved");
              void (user ? listBookmarkPosts() : listPostsByIds(listBookmarks())).then(setSaved).catch(() => undefined);
            }}
            className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-medium", tab === "saved" ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06]")}
          >
            收藏
          </button>
        </div>
      </section>
      {!loaded ? <PostSkeleton count={3} /> : null}
      {loaded && error ? (
        <EmptyState
          icon={UserRound}
          title="個人頁載入失敗"
          hint={error}
          action={
            <Button variant="soft" onClick={() => setAttempt(attempt + 1)}>
              再試一次
            </Button>
          }
        />
      ) : null}
      {loaded && !error && shown.length === 0 ? (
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
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} onChange={(next) => update(next.id, next)} onDelete={drop} />
      ))}
      {editing && profile ? <ProfileEditor profile={profile} onSaved={profileSaved} onClose={() => setEditing(false)} /> : null}
    </div>
  );
}

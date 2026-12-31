"use client";

import { useParams, useRouter } from "next/navigation";
import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/tongjie/Avatar";
import { PostRow } from "@/components/tongjie/PostRow";
import { ProfileEditor } from "@/components/tongjie/ProfileEditor";
import { getCohortMe, type CohortProfile } from "@/lib/cohort";
import { Button, EmptyState, LINE, PageHeader, PostSkeleton, Tag } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { getProfile, listThreadPosts, toggleLike, type CommunityPost, type CommunityProfile } from "@/lib/community";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const params = useParams<{ handle: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [missing, setMissing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [me, setMe] = useState<CohortProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setMe(null);
      return;
    }
    void getCohortMe().then(setMe).catch(() => setMe(null));
  }, [userId]);

  function profileSaved(next: CohortProfile) {
    setMe(next);
    setProfile((prev) => (prev ? { ...prev, name: next.name, grade: next.grade, city: next.city, bio: next.bio } : prev));
    setPosts((rows) => rows.map((item) => ({ ...item, author_name: next.name, author_grade: next.grade, author_city: next.city })));
  }

  function drop(id: number) {
    setPosts((rows) => rows.filter((item) => item.id !== id));
    setProfile((prev) => (prev ? { ...prev, post_count: Math.max(0, prev.post_count - 1) } : prev));
  }

  useEffect(() => {
    setLoaded(false);
    void getProfile(params.handle)
      .then((row) => {
        setProfile(row);
        setMissing(false);
      })
      .catch(() => {
        setProfile(null);
        setMissing(true);
      });
    void listThreadPosts({ author: params.handle })
      .then(setPosts)
      .catch(() => setPosts([]))
      .finally(() => setLoaded(true));
  }, [params.handle]);

  const person = posts[0];
  const name = profile?.name || person?.author_name || params.handle;
  const hue = profile?.hue ?? person?.author_hue ?? 200;
  const grade = profile?.grade || person?.author_grade;
  const city = profile?.city || person?.author_city;

  async function like(post: CommunityPost) {
    if (!user) {
      router.push(`/login?next=/tongjie/u/${params.handle}`);
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader
        title={params.handle}
        subtitle={profile ? t("page.postCount", { count: profile.post_count }) : undefined}
        back={() => (window.history.length > 1 ? router.back() : router.push("/tongjie"))}
      />
      <section className={cn("border-b", LINE)}>
        <div className="h-16 bg-neutral-100 dark:bg-white/[0.04]" />
        <div className="px-4 pb-5">
          <div className="flex items-start justify-between gap-3">
            <div className="relative -mt-10 inline-flex rounded-full bg-white p-1 dark:bg-[#0c0f13]">
              <Avatar name={name} hue={hue} size={76} />
            </div>
            {me && profile && me.handle === profile.handle ? (
              <Button variant="soft" size="sm" className="mt-3" onClick={() => setEditing(true)}>
                編輯個人檔案
              </Button>
            ) : null}
          </div>
          <h2 className="mt-3 flex items-center gap-2 text-[22px] font-semibold leading-7 tracking-tight">
            {name}
            {profile?.demo ? (
              <span className="rounded-full bg-neutral-100 px-1.5 text-[11px] font-medium leading-5 text-neutral-500 dark:bg-white/[0.07]">
                示意
              </span>
            ) : null}
          </h2>
          <p className="text-[14px] text-neutral-500">{params.handle}</p>
          {profile?.demo ? (
            <p className="mt-2 text-[13px] leading-6 text-neutral-500">這是示範帳號，不是真實學生。</p>
          ) : null}
          {grade || city ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {grade ? <Tag tone="accent">{grade}</Tag> : null}
              {city ? <Tag>{city}</Tag> : null}
              {profile ? <Tag>{profile.post_count} 則貼文</Tag> : null}
            </div>
          ) : null}
          {profile?.bio ? <p className="mt-3 max-w-md break-words text-[15px] leading-[1.7] text-neutral-700 dark:text-neutral-300">{profile.bio}</p> : null}
        </div>
      </section>
      {!loaded ? <PostSkeleton count={3} /> : null}
      {loaded && posts.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="這裡還沒有貼文"
          hint={missing ? "這個人還沒有貼文，或這個帳號不存在。" : "這個人還沒有貼文。"}
        />
      ) : null}
      {posts.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} onDelete={drop} />
      ))}
      {editing && me ? <ProfileEditor profile={me} onSaved={profileSaved} onClose={() => setEditing(false)} /> : null}
    </div>
  );
}

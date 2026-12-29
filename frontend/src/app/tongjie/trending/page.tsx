"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { useRouter } from "next/navigation";
import { PostRow } from "@/components/tongjie/PostRow";
import { EmptyState, PageHeader, PostSkeleton } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { toggleLike, type CommunityPost } from "@/lib/community";
import { getTrending } from "@/lib/cohort";

export default function TrendingPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [tags, setTags] = useState<{ tag: string; count: number }[]>([]);

  useEffect(() => {
    void getTrending()
      .then((data) => {
        setPosts(data.posts);
        setTags(data.hashtags);
      })
      .catch(() => setPosts([]));
  }, []);

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie/trending");
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => (prev ? prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)) : prev));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("nav.trending")} subtitle={t("page.trendingSubtitle")} />
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2 px-4 py-3">
          {tags.map((item) => (
            <Link key={item.tag} href={`/tongjie/discuss?hashtag=${encodeURIComponent(item.tag)}`} className="rounded-full bg-neutral-100 px-3 py-1 text-[13px] dark:bg-white/[0.06]">
              #{item.tag} · {item.count}
            </Link>
          ))}
        </div>
      ) : null}
      {posts === null ? <PostSkeleton /> : null}
      {posts && posts.length === 0 ? <EmptyState icon={Flame} title="還沒有出現有互動的討論" hint="有人按讚或回覆後，才會排進熱門。" /> : null}
      {posts?.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
      ))}
    </div>
  );
}

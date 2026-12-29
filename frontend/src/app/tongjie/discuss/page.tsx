"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Composer } from "@/components/tongjie/Composer";
import { PostRow } from "@/components/tongjie/PostRow";
import { Chip, ChipRow, EmptyState, PageHeader, PostSkeleton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { listThreadPosts, POST_TOPICS, toggleLike, type CommunityPost } from "@/lib/community";

function DiscussFeed() {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const hashtag = params.get("hashtag") || "";
  const [topic, setTopic] = useState("");
  const [sort, setSort] = useState("new");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(await listThreadPosts({ ...(topic ? { topic } : {}), ...(hashtag ? { hashtag } : {}), sort: sort === "hot" ? "hot" : undefined }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "載入失敗");
    } finally {
      setLoading(false);
    }
  }, [topic, hashtag, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie/discuss");
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("nav.discuss")} subtitle={hashtag ? `#${hashtag}` : t("page.discussSubtitle")} right={<button type="button" onClick={() => setCompose(true)} className={btn("accent", "sm")}>{t("common.post")}</button>}>
        <ChipRow>
          <Chip active={!topic} onClick={() => setTopic("")}>全部</Chip>
          {POST_TOPICS.filter((item) => item !== "匿名" && item !== "成績").map((item) => (
            <Chip key={item} active={topic === item} onClick={() => setTopic(item)}>{item}</Chip>
          ))}
          <Chip active={sort === "hot"} onClick={() => setSort(sort === "hot" ? "new" : "hot")}>熱門排序</Chip>
        </ChipRow>
      </PageHeader>
      {loading && posts.length === 0 ? <PostSkeleton /> : null}
      {error ? <p className="px-4 py-6 text-[14px] text-red-600">{error}</p> : null}
      {!loading && !error && posts.length === 0 ? (
        <EmptyState icon={MessageSquareText} title="這個分類還沒有討論" hint="先寫你實際卡住的那一步。" action={<button type="button" onClick={() => setCompose(true)} className={btn("accent", "md")}>寫第一則</button>} />
      ) : null}
      {posts.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
      ))}
      <Composer open={compose} onClose={() => setCompose(false)} onPosted={() => void load()} defaults={{ topic }} />
    </div>
  );
}

export default function DiscussPage() {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <DiscussFeed />
    </Suspense>
  );
}

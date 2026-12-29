"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { Composer } from "@/components/tongjie/Composer";
import { PostRow } from "@/components/tongjie/PostRow";
import { EmptyState, PageHeader, PostSkeleton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { listThreadPosts, toggleLike, type CommunityPost } from "@/lib/community";

export function TopicFeed({
  title,
  subtitle,
  topic,
  anonymous,
  examYear,
  composeHref,
  emptyTitle,
  emptyHint,
  extra,
}: {
  title: string;
  subtitle?: string;
  topic?: string;
  anonymous?: boolean;
  examYear?: string;
  composeHref: string;
  emptyTitle: string;
  emptyHint: string;
  extra?: React.ReactNode;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(
        await listThreadPosts({
          ...(topic ? { topic } : {}),
          ...(anonymous ? { anonymous: true } : {}),
          ...(examYear ? { exam_year: examYear } : {}),
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "載入失敗");
    } finally {
      setLoading(false);
    }
  }, [topic, anonymous, examYear]);

  useEffect(() => {
    void load();
  }, [load]);

  async function like(post: CommunityPost) {
    if (!user) {
      router.push(`/login?next=${composeHref}`);
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader
        title={title}
        subtitle={subtitle}
        right={
          <button type="button" onClick={() => setCompose(true)} className={btn("accent", "sm")}>
            發文
          </button>
        }
      />
      {extra}
      {loading && posts.length === 0 ? <PostSkeleton /> : null}
      {error ? <p className="px-4 py-6 text-[14px] text-red-600 dark:text-red-400">{error}</p> : null}
      {!loading && !error && posts.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={emptyTitle}
          hint={emptyHint}
          action={
            <button type="button" onClick={() => setCompose(true)} className={btn("accent", "md")}>
              寫第一則
            </button>
          }
        />
      ) : null}
      {posts.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
      ))}
      <Composer
        open={compose}
        onClose={() => setCompose(false)}
        onPosted={() => void load()}
        defaults={{ topic, anonymous, exam_year: examYear }}
      />
      <p className="sr-only">
        <Link href={composeHref}>發文</Link>
      </p>
    </div>
  );
}

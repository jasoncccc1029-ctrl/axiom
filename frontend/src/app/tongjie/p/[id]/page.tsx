"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MessagesSquare } from "lucide-react";
import { Avatar } from "@/components/tongjie/Avatar";
import { PostRow } from "@/components/tongjie/PostRow";
import { Button, EmptyState, FIELD, GLASS, LINE, PageHeader, PostSkeleton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { ago, commentOnPost, getPost, toggleLike, type CommunityPostDetail } from "@/lib/community";
import { cn } from "@/lib/utils";

export default function ThreadPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const [post, setPost] = useState<CommunityPostDetail | null>(null);
  const [body, setBody] = useState("");
  const [parentId, setParentId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getPost(Number(params.id))
      .then(setPost)
      .catch((err) => setError(err instanceof Error ? err.message : "載入失敗"));
  }, [params.id]);

  async function like() {
    if (!post) return;
    if (!user) {
      router.push(`/login?next=/tongjie/p/${post.id}`);
      return;
    }
    const next = await toggleLike(post.id);
    setPost({ ...post, ...next });
  }

  async function reply(e: FormEvent) {
    e.preventDefault();
    if (!post || !body.trim()) return;
    if (!user) {
      router.push(`/login?next=/tongjie/p/${post.id}`);
      return;
    }
    try {
      const comment = await commentOnPost(post.id, body.trim(), { parent_id: parentId, anonymous: Boolean(post.anonymous) });
      setPost({ ...post, comments: [...post.comments, comment], comment_count: post.comment_count + 1 });
      setBody("");
      setParentId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "留言失敗");
    }
  }

  if (!post && !error) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader title={t("page.thread")} back="/tongjie" />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <PostSkeleton count={2} />
          <p className="sr-only">載入這則…</p>
        </div>
      </div>
    );
  }
  if (!post) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader title={t("page.thread")} back="/tongjie" />
        <EmptyState
          icon={MessagesSquare}
          title="找不到這則貼文"
          hint={error ?? undefined}
          action={
            <Link href="/tongjie" className={btn("soft", "md")}>
              回首頁
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title={t("page.thread")} subtitle={post.comment_count > 0 ? t("page.replies", { count: post.comment_count }) : undefined} back="/tongjie" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PostRow post={post} onLike={() => void like()} linked={false} detail />
        <div className={cn("flex items-center justify-between border-b bg-neutral-50/70 px-4 py-2.5 dark:bg-white/[0.02]", LINE)}>
          <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">回覆</h2>
          <span className="text-[12.5px] tabular-nums text-neutral-400">{post.comments.length}</span>
        </div>
        {post.comments.map((comment) => {
          const parent = comment.parent_id ? post.comments.find((item) => item.id === comment.parent_id) : null;
          const anonymous = Boolean(comment.anonymous) && !comment.mine;
          const href = anonymous ? `/tongjie/p/${post.id}` : `/tongjie/u/${comment.author_handle || comment.author_id}`;
          return (
            <div key={comment.id} className={cn("flex gap-3 border-b px-4 py-3.5", LINE, comment.parent_id ? "pl-10" : "")}>
              <Link href={href} className="shrink-0 self-start transition active:scale-95">
                <Avatar name={comment.author_name} hue={comment.author_hue} size={34} />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-2 text-[14px] leading-5">
                  <Link href={href} className="truncate font-semibold hover:underline">
                    {comment.author_name}
                  </Link>
                  {comment.demo ? (
                    <span className="shrink-0 rounded-full bg-neutral-100 px-1.5 text-[11px] font-medium leading-5 text-neutral-500 dark:bg-white/[0.07]">
                      示意
                    </span>
                  ) : null}
                  {comment.author_grade ? <span className="text-[12.5px] text-neutral-500">{comment.author_grade}</span> : null}
                  <span className="ml-auto shrink-0 text-[12.5px] tabular-nums text-neutral-400">{ago(comment.created_at)}</span>
                </p>
                {parent ? <p className="mt-1 text-[12.5px] text-neutral-500">回覆 {parent.author_name}</p> : null}
                <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-[1.7] text-neutral-800 dark:text-neutral-200">{comment.body}</p>
                {user ? (
                  <button type="button" onClick={() => setParentId(comment.id)} className="mt-1 text-[12.5px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
                    回覆這則
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
        {post.comments.length === 0 ? (
          <p className="px-4 py-10 text-center text-[14px] leading-6 text-neutral-500">還沒有人回覆。說說你實際怎麼做的。</p>
        ) : null}
        {error ? <p className="px-4 py-2 text-[13px] text-red-600 dark:text-red-400">{error}</p> : null}
      </div>
      <form onSubmit={reply} className={cn("shrink-0 border-t px-4 py-3", LINE, GLASS)}>
        {user ? (
          <div className="flex items-center gap-2">
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={parentId ? "回覆這則留言" : "回覆你實際做過的做法"}
              className={cn(FIELD, "flex-1")}
            />
            <Button type="submit" variant="accent" size="md" disabled={!body.trim()}>
              回覆
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13.5px] text-neutral-500">想回覆的話，先登入。</p>
            <Link href={`/login?next=/tongjie/p/${post.id}`} className={btn("accent", "sm")}>
              登入後回覆
            </Link>
          </div>
        )}
      </form>
    </div>
  );
}

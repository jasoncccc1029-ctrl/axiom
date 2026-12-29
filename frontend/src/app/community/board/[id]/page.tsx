"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommunityNav } from "@/components/community/CommunityNav";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/lib/auth";
import {
  commentOnPost,
  deleteComment,
  deletePost,
  formatWhen,
  getPost,
  toggleLike,
  type CommunityPostDetail,
} from "@/lib/community";

export default function PostPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { push } = useToast();
  const [post, setPost] = useState<CommunityPostDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPost(await getPost(Number(params.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入文章");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function like() {
    if (!post) return;
    if (!user) {
      push("登入後才能標記有用", "error");
      return;
    }
    try {
      const next = await toggleLike(post.id);
      setPost({ ...post, ...next });
    } catch (err) {
      push(err instanceof Error ? err.message : "操作失敗", "error");
    }
  }

  async function onComment(e: FormEvent) {
    e.preventDefault();
    if (!post) return;
    try {
      const comment = await commentOnPost(post.id, body);
      setPost({
        ...post,
        comments: [...post.comments, comment],
        comment_count: post.comment_count + 1,
      });
      setBody("");
    } catch (err) {
      push(err instanceof Error ? err.message : "留言失敗", "error");
    }
  }

  async function removeComment(id: number) {
    if (!post) return;
    try {
      await deleteComment(id);
      setPost({
        ...post,
        comments: post.comments.filter((item) => item.id !== id),
        comment_count: Math.max(0, post.comment_count - 1),
      });
    } catch (err) {
      push(err instanceof Error ? err.message : "刪除失敗", "error");
    }
  }

  async function removePost() {
    if (!post) return;
    try {
      await deletePost(post.id);
      router.push(post.kind === "advice" ? "/community/advice" : "/community/board");
    } catch (err) {
      push(err instanceof Error ? err.message : "刪除失敗", "error");
    }
  }

  const back = post?.kind === "advice" ? "/community/advice" : "/community/board";

  return (
    <div>
      <CommunityNav />
      {loading ? <LoadingBlock rows={4} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {post ? (
        <article className="mx-auto max-w-3xl">
          <Link href={back} className="text-sm text-ink-400 hover:text-ink-700">
            返回{post.kind === "advice" ? "學長姐建議" : "看板"}
          </Link>
          <p className="mt-4 text-xs text-accent-700 dark:text-accent-300">
            {[post.board, post.highlight, post.cohort].filter(Boolean).join(" · ")}
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-tight text-ink-950 dark:text-ink-50">
            {post.title}
          </h1>
          <p className="mt-2 text-sm text-ink-400">
            {post.author_name} · {formatWhen(post.created_at)}
          </p>
          <div className="mt-6 whitespace-pre-wrap text-sm leading-7 text-ink-700 dark:text-ink-200">
            {post.body}
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button type="button" className="btn-ghost" onClick={() => void like()}>
              {post.liked ? "已標記有用" : "有用"} · {post.like_count}
            </button>
            {user && user.id === post.author_id && !post.editorial ? (
              <button type="button" className="text-sm text-red-600" onClick={() => void removePost()}>
                刪除文章
              </button>
            ) : null}
          </div>

          <section className="mt-10">
            <h2 className="text-sm font-medium text-ink-800 dark:text-ink-200">
              留言 {post.comments.length}
            </h2>
            <div className="mt-3 space-y-3">
              {post.comments.map((comment) => (
                <div key={comment.id} className="rounded-2xl border border-ink-100 bg-white px-4 py-3 dark:border-ink-700 dark:bg-ink-900">
                  <p className="text-xs text-ink-400">
                    {comment.author_name} · {formatWhen(comment.created_at)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-ink-800 dark:text-ink-100">
                    {comment.body}
                  </p>
                  {user && user.id === comment.author_id ? (
                    <button
                      type="button"
                      className="mt-2 text-xs text-ink-400 hover:text-red-600"
                      onClick={() => void removeComment(comment.id)}
                    >
                      刪除
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            {user ? (
              <form onSubmit={onComment} className="mt-4 space-y-3">
                <textarea
                  className="field"
                  rows={4}
                  placeholder="寫你實際做過的做法"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
                <button type="submit" className="btn-primary">
                  留言
                </button>
              </form>
            ) : (
              <Link
                href={`/login?next=/community/board/${post.id}`}
                className="mt-4 inline-block text-sm text-accent-700 dark:text-accent-300"
              >
                登入後留言
              </Link>
            )}
          </section>
        </article>
      ) : null}
    </div>
  );
}

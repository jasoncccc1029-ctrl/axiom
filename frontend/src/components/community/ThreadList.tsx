"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { CommunityNav } from "@/components/community/CommunityNav";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/lib/auth";
import {
  BOARDS,
  createPost,
  formatWhen,
  listPosts,
  SUBJECTS,
  type CommunityPost,
} from "@/lib/community";

export function ThreadList({ kind }: { kind: "board" | "advice" }) {
  const { user } = useAuth();
  const { push } = useToast();
  const [board, setBoard] = useState("全部");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [picked, setPicked] = useState(kind === "advice" ? "國文" : "國文");
  const [cohort, setCohort] = useState("");
  const [highlight, setHighlight] = useState("");
  const filters = kind === "advice" ? ["全部", ...SUBJECTS, "升學"] : ["全部", ...BOARDS];

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(await listPosts(kind, board === "全部" ? undefined : board));
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入文章");
    } finally {
      setLoading(false);
    }
  }, [board, kind]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await createPost({
        kind,
        board: picked,
        title,
        body,
        cohort,
        highlight,
      });
      setPosts((prev) => [created, ...prev]);
      setOpen(false);
      setTitle("");
      setBody("");
      setCohort("");
      setHighlight("");
    } catch (err) {
      push(err instanceof Error ? err.message : "發布失敗", "error");
    }
  }

  const next = kind === "advice" ? "/community/advice" : "/community/board";

  return (
    <div>
      <CommunityNav />
      <PageHeader
        title={kind === "advice" ? "學長姐建議" : "看板"}
        subtitle={
          kind === "advice"
            ? "寫下你當時的程度、實際做的事，以及不會再做的事。起始文章是整理，不是某一位學長的親身分數。"
            : "依科目討論做法。留言請寫你做過的步驟。"
        }
        action={
          user ? (
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
              {kind === "advice" ? "寫建議" : "發文"}
            </button>
          ) : (
            <Link href={`/login?next=${next}`} className="btn-primary">
              登入後發文
            </Link>
          )
        }
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {filters.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setBoard(name)}
            className={
              board === name
                ? "rounded-full bg-ink-950 px-3 py-1 text-xs text-white dark:bg-ink-100 dark:text-ink-950"
                : "rounded-full px-3 py-1 text-xs text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800"
            }
          >
            {name}
          </button>
        ))}
      </div>

      {loading ? <LoadingBlock rows={4} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && posts.length === 0 ? (
        <EmptyState title="這個看板還沒有文章" />
      ) : null}

      {!loading && !error && posts.length > 0 ? (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link key={post.id} href={`/community/board/${post.id}`} className="panel block p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-400">
                <span className="text-accent-700 dark:text-accent-300">{post.board}</span>
                <span>{post.author_name}</span>
                {post.highlight ? <span>{post.highlight}</span> : null}
                {post.cohort ? <span>{post.cohort}</span> : null}
                <span>{formatWhen(post.created_at)}</span>
              </div>
              <h2 className="mt-2 font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
                {post.title}
              </h2>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-ink-500 dark:text-ink-400">
                {post.body}
              </p>
              <p className="mt-3 text-xs text-ink-400">
                {post.comment_count} 則留言 · {post.like_count} 人覺得有用
              </p>
            </Link>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/40 p-4 sm:items-center">
          <form onSubmit={onCreate} className="panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <h2 className="font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
              {kind === "advice" ? "寫一則建議" : "發一篇文章"}
            </h2>
            <div className="mt-5 space-y-4">
              <label className="block text-sm">
                <span className="label-quiet">看板</span>
                <select className="field" value={picked} onChange={(e) => setPicked(e.target.value)}>
                  {(kind === "advice" ? [...SUBJECTS, "升學"] : BOARDS).map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              {kind === "advice" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="label-quiet">屆別，例如 115學測</span>
                    <input className="field" value={cohort} onChange={(e) => setCohort(e.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="label-quiet">結果，例如 英文 13</span>
                    <input
                      className="field"
                      value={highlight}
                      onChange={(e) => setHighlight(e.target.value)}
                    />
                  </label>
                </div>
              ) : null}
              <label className="block text-sm">
                <span className="label-quiet">標題</span>
                <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className="block text-sm">
                <span className="label-quiet">內文</span>
                <textarea
                  className="field"
                  rows={7}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
                取消
              </button>
              <button type="submit" className="btn-primary">
                發布
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

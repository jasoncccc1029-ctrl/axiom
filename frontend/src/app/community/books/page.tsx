"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { CommunityNav } from "@/components/community/CommunityNav";
import { PageHeader } from "@/components/layout/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/lib/auth";
import {
  createBook,
  listBooks,
  SUBJECTS,
  STAGES,
  voteBook,
  type Book,
} from "@/lib/community";

export default function BooksPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [subject, setSubject] = useState("全部");
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [stage, setStage] = useState<(typeof STAGES)[number]>("總複習");
  const [blurb, setBlurb] = useState("");
  const [newSubject, setNewSubject] = useState<(typeof SUBJECTS)[number]>("國文");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBooks(await listBooks(subject === "全部" ? undefined : subject));
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入書單");
    } finally {
      setLoading(false);
    }
  }, [subject]);

  useEffect(() => {
    void load();
  }, [load]);

  async function vote(book: Book, score: number) {
    if (!user) {
      push("登入後才能評分", "error");
      return;
    }
    try {
      const next = await voteBook(book.id, score);
      setBooks((prev) =>
        prev
          .map((item) => (item.id === book.id ? next : item))
          .sort((a, b) => {
            const aVoted = a.votes > 0 ? 0 : 1;
            const bVoted = b.votes > 0 ? 0 : 1;
            if (aVoted !== bVoted) return aVoted - bVoted;
            return (b.average ?? 0) - (a.average ?? 0) || b.votes - a.votes;
          })
      );
    } catch (err) {
      push(err instanceof Error ? err.message : "評分失敗", "error");
    }
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    try {
      await createBook({
        subject: newSubject,
        title,
        publisher,
        stage,
        blurb,
      });
      setOpen(false);
      setTitle("");
      setPublisher("");
      setBlurb("");
      if (subject === newSubject) {
        setBooks(await listBooks(newSubject));
      } else {
        setSubject(newSubject);
      }
    } catch (err) {
      push(err instanceof Error ? err.message : "新增失敗", "error");
    }
  }

  const groups = books.reduce<Record<string, Book[]>>((acc, book) => {
    acc[book.subject] = acc[book.subject] ?? [];
    acc[book.subject].push(book);
    return acc;
  }, {});

  return (
    <div>
      <CommunityNav />
      <PageHeader
        title="參考書排行"
        subtitle="名次來自同學的 1–5 分。還沒有人評的書會排在後面，這份書單只是討論起點。"
        action={
          user ? (
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
              補上一本
            </button>
          ) : (
            <Link href="/login?next=/community/books" className="btn-primary">
              登入後評分
            </Link>
          )
        }
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {["全部", ...SUBJECTS].map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setSubject(name)}
            className={
              subject === name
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
      {!loading && !error && books.length === 0 ? (
        <EmptyState title="這個科目還沒有書" description="登入後可以補上你真正用過的版本。" />
      ) : null}

      {!loading && !error
        ? Object.entries(groups).map(([name, items]) => (
            <section key={name} className="mb-8">
              {subject === "全部" ? (
                <h2 className="mb-3 text-sm font-medium text-ink-800 dark:text-ink-200">{name}</h2>
              ) : null}
              <div className="space-y-3">
                {items.map((book, index) => (
                  <article key={book.id} className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                    <div className="w-10 shrink-0 font-display text-2xl text-ink-300 dark:text-ink-600">
                      {index + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="text-base text-ink-950 dark:text-ink-50">{book.title}</h3>
                        <span className="text-xs text-ink-400">
                          {[book.publisher, book.stage].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                      {book.blurb ? (
                        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{book.blurb}</p>
                      ) : null}
                      <p className="mt-2 text-sm text-ink-700 dark:text-ink-200">
                        {book.votes > 0 ? (
                          <>
                            {book.average?.toFixed(1)} 分
                            <span className="text-ink-400"> · {book.votes} 人</span>
                          </>
                        ) : (
                          <span className="text-ink-400">還沒有人評分</span>
                        )}
                        {book.my_score ? (
                          <span className="text-ink-400"> · 你給了 {book.my_score}</span>
                        ) : null}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() => void vote(book, score)}
                          className={
                            book.my_score !== null && score <= book.my_score
                              ? "h-8 w-8 rounded-full bg-accent-700 text-xs text-white dark:bg-accent-400 dark:text-ink-950"
                              : "h-8 w-8 rounded-full border border-ink-200 text-xs text-ink-500 hover:border-accent-400 dark:border-ink-700"
                          }
                          aria-label={`給 ${score} 分`}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))
        : null}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/40 p-4 sm:items-center">
          <form onSubmit={onCreate} className="panel w-full max-w-lg p-6">
            <h2 className="font-display text-2xl tracking-tight text-ink-950 dark:text-ink-50">
              補上參考書
            </h2>
            <div className="mt-5 space-y-4">
              <label className="block text-sm">
                <span className="label-quiet">科目</span>
                <select
                  className="field"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value as (typeof SUBJECTS)[number])}
                >
                  {SUBJECTS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="label-quiet">書名</span>
                <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className="block text-sm">
                <span className="label-quiet">出版社或作者</span>
                <input
                  className="field"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="label-quiet">類型</span>
                <select
                  className="field"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as (typeof STAGES)[number])}
                >
                  {STAGES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="label-quiet">你怎麼用它</span>
                <textarea
                  className="field"
                  rows={3}
                  value={blurb}
                  onChange={(e) => setBlurb(e.target.value)}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
                取消
              </button>
              <button type="submit" className="btn-primary">
                送出
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

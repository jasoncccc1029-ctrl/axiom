"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookX, ExternalLink, MessageSquareText, Star } from "lucide-react";
import { BookCover } from "@/components/tongjie/BookCover";
import { PostRow } from "@/components/tongjie/PostRow";
import { btn, CARD, EmptyState, FIELD_BOX, LINE, PageHeader, SectionLabel, Tag } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { getBook, listThreadPosts, shopeeBuyUrl, STAGES, toggleLike, voteBook, type Book, type CommunityPost } from "@/lib/community";
import { listBookReviews, writeBookReview, type BookReview } from "@/lib/cohort";
import { cn } from "@/lib/utils";

export default function BookDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const [book, setBook] = useState<Book | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [used, setUsed] = useState(false);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewStage, setReviewStage] = useState("總複習");
  const [reviewRating, setReviewRating] = useState(4);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = Number(params.id);
    void getBook(id)
      .then(setBook)
      .catch((err) => {
        setBook(null);
        setError(err instanceof Error ? err.message : "載入失敗");
      });
    void listThreadPosts({ book_id: id }).then(setPosts).catch(() => setPosts([]));
    void listBookReviews(id).then(setReviews).catch(() => setReviews([]));
  }, [params.id]);

  async function vote(score: number) {
    if (!book) return;
    if (!user) {
      router.push(`/login?next=/tongjie/books/${book.id}`);
      return;
    }
    try {
      setBook(await voteBook(book.id, score));
    } catch (err) {
      setError(err instanceof Error ? err.message : "評分失敗");
    }
  }

  async function like(post: CommunityPost) {
    if (!user) {
      router.push(`/login?next=/tongjie/books/${params.id}`);
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  if (!book && !error) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageHeader title={t("nav.books")} back="/tongjie/books" />
        <div aria-hidden className="flex gap-4 px-4 py-6">
          <div className="tj-skel aspect-[3/4] w-36 shrink-0 rounded-md" />
          <div className="flex-1 space-y-3">
            <div className="tj-skel h-3 w-24" />
            <div className="tj-skel h-6 w-full" />
            <div className="tj-skel h-3.5 w-4/5" />
            <div className="tj-skel h-8 w-28" />
          </div>
        </div>
        <p className="sr-only">載入這本書…</p>
      </div>
    );
  }
  if (!book) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageHeader title={t("nav.books")} back="/tongjie/books" />
        <EmptyState
          icon={BookX}
          title="找不到這本書"
          action={
            <Link href="/tongjie/books" className={btn("soft", "md")}>
              回書榜
            </Link>
          }
        />
      </div>
    );
  }

  const mine = book.my_score ?? 0;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={book.title} back="/tongjie/books" />

      <section className={cn("border-b", LINE)}>
        <div className="flex gap-5 px-4 pb-6 pt-6">
          <BookCover title={book.title} publisher={book.publisher} subject={book.subject} palette={book.palette} cover={book.cover} className="w-[128px] sm:w-[148px]" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              <Tag tone="accent">{book.subject}</Tag>
              <Tag>{book.publisher}</Tag>
              <Tag>{book.stage}</Tag>
              {book.rec_avoid ? <Tag tone="rose">避雷</Tag> : null}
              {book.rec_label && !book.rec_avoid ? <Tag tone="warm">{book.rec_label}</Tag> : null}
            </div>
            <h2 className="mt-2.5 text-[21px] font-semibold leading-[1.35] tracking-tight">{book.title}</h2>
            {book.rec_blurb || book.audience || book.blurb ? (
              <p className="mt-2 text-[14px] leading-[1.7] text-neutral-600 dark:text-neutral-300">{book.rec_blurb || book.audience || book.blurb}</p>
            ) : null}
            <p className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-[30px] font-semibold leading-none tabular-nums">{book.votes > 0 ? book.average?.toFixed(1) : "–"}</span>
              <Star className="h-4 w-4 self-center fill-amber-400 text-amber-400" />
              <span className="text-[13px] tabular-nums text-neutral-500">{book.votes} 人評過</span>
            </p>
            <p className="mt-2 text-[13px] font-medium text-orange-500">
              {book.sold ? `蝦皮已售 ${book.sold >= 10000 ? `${book.sold / 10000}萬+` : `${book.sold.toLocaleString()}+`}` : "尚無蝦皮已售資料"}
            </p>
            <a
              href={shopeeBuyUrl(book)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-[13.5px] font-semibold text-white transition duration-150 hover:bg-orange-600 active:scale-95"
            >
              去蝦皮購買
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      <section className="px-4 pt-4">
        <div className={cn(CARD, "p-4")}>
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold">你的評分</p>
            <p className="text-[12.5px] text-neutral-500">{book.my_score ? `你給了 ${book.my_score} 分` : "1–5 分"}</p>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => void vote(score)}
                aria-label={`評 ${score} 分`}
                aria-pressed={book.my_score !== null && score <= mine}
                className={cn(
                  "h-11 rounded-xl font-mono text-[15px] font-semibold tabular-nums transition duration-150 active:scale-90",
                  book.my_score !== null && score <= mine
                    ? "bg-accent-600 text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 dark:bg-white/[0.06] dark:text-neutral-300 dark:hover:bg-white/10"
                )}
              >
                {score}
              </button>
            ))}
          </div>
          {!user ? <p className="mt-3 text-[12.5px] text-neutral-500">登入後評分會算進名次。</p> : null}
        </div>
        {book.blurb && book.audience ? <p className="mt-4 px-1 text-[14.5px] leading-[1.8] text-neutral-600 dark:text-neutral-300">{book.blurb}</p> : null}
        {error ? <p className="mt-3 px-1 text-[13px] text-red-600 dark:text-red-400">{error}</p> : null}
      </section>

      <section className="px-4 pt-4">
        <div className={cn(CARD, "space-y-2 p-4")}>
          <p className="text-[14px] font-semibold">使用心得</p>
          <p className="text-[12.5px] text-neutral-500">只有實際用過這本書，才能留下心得。</p>
          {user ? (
            <>
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" checked={used} onChange={(e) => setUsed(e.target.checked)} />
                我實際用過這本書
              </label>
              <select value={reviewStage} onChange={(e) => setReviewStage(e.target.value)} className={FIELD_BOX}>
                {STAGES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))} className={FIELD_BOX}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <option key={score} value={score}>
                    {score} 分
                  </option>
                ))}
              </select>
              <textarea value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} className={FIELD_BOX} rows={3} placeholder="你實際怎麼用、哪裡有用、哪裡不適合" />
              <button
                type="button"
                className={btn("accent", "sm")}
                disabled={!used || !reviewBody.trim()}
                onClick={() => {
                  void writeBookReview(book.id, { used, stage: reviewStage, rating: reviewRating, body: reviewBody })
                    .then((result) => {
                      setReviews(result.reviews);
                      setReviewBody("");
                    })
                    .catch((err) => setError(err instanceof Error ? err.message : "心得送不出去"));
                }}
              >
                送出心得
              </button>
            </>
          ) : (
            <p className="text-[13px] text-neutral-500">登入後才能寫使用心得。</p>
          )}
          {reviews.length === 0 ? <p className="text-[13px] text-neutral-500">還沒有人留下使用心得。</p> : null}
          {reviews.map((review) => (
            <div key={review.id} className="border-t border-black/[0.06] pt-2 dark:border-white/[0.08]">
              <p className="text-[13px] font-medium">
                {review.author_name} · {review.rating} 分 · {review.stage}
              </p>
              <p className="mt-1 text-[14px] leading-6 text-neutral-700 dark:text-neutral-300">{review.body}</p>
            </div>
          ))}
        </div>
      </section>

      <SectionLabel
        className="mt-2"
        right={<span className="text-[12.5px] tabular-nums text-neutral-400">{posts.length > 0 ? `${posts.length} 則` : ""}</span>}
      >
        提到這本書
      </SectionLabel>
      <div className={cn("border-t", LINE)}>
        {posts.length === 0 ? (
          <EmptyState icon={MessageSquareText} title="還沒有人提到這本書" hint="還沒有人把這本書貼進討論串。你可以第一個寫下用法。" />
        ) : null}
        {posts.map((post) => (
          <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
        ))}
      </div>
    </div>
  );
}

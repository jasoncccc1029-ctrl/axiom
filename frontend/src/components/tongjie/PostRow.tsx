"use client";

import { memo, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, ChevronRight, Heart, MessageCircle, Send, Star } from "lucide-react";
import { Avatar } from "@/components/tongjie/Avatar";
import { BookCover } from "@/components/tongjie/BookCover";
import { LINE, Tag } from "@/components/tongjie/ui";
import { ago, POST_KIND_LABEL, type CommunityPost } from "@/lib/community";
import { reportContent, toggleBookmarkApi } from "@/lib/cohort";
import { isBookmarked, toggleBookmark } from "@/lib/tongjie-bookmarks";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ACTION =
  "inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums transition duration-150 active:scale-90";

export const PostRow = memo(function PostRow({
  post,
  onLike,
  linked = true,
  detail = false,
}: {
  post: CommunityPost;
  onLike?: (post: CommunityPost) => void;
  linked?: boolean;
  detail?: boolean;
}) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(Boolean(post.bookmarked));
  const [reported, setReported] = useState(false);
  const anonymous = Boolean(post.anonymous) && !post.mine;
  const profileHref = anonymous ? `/tongjie/p/${post.id}` : `/tongjie/u/${post.author_handle || post.author_id}`;
  const meta = anonymous
    ? "匿名"
    : [post.author_handle ? `@${post.author_handle}` : "", post.author_grade, post.author_city].filter(Boolean).join(" · ");
  const kindLabel = POST_KIND_LABEL[post.kind];

  useEffect(() => {
    setSaved(Boolean(post.bookmarked) || isBookmarked(post.id));
  }, [post.id, post.bookmarked]);

  const text = (
    <p
      className={cn(
        "whitespace-pre-wrap break-words text-neutral-800 dark:text-neutral-200",
        detail ? "text-[17px] leading-[1.75]" : "text-[16px] leading-[1.7]"
      )}
    >
      {post.body}
    </p>
  );

  return (
    <article className={cn("flex gap-3.5 border-b px-5 py-4 md:px-6", LINE, !detail && "transition-colors duration-150 hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]")}>
      <Link href={profileHref} className="shrink-0 self-start transition active:scale-95">
        <Avatar name={post.author_name} hue={post.author_hue} size={detail ? 44 : 42} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-baseline gap-2">
          <Link href={profileHref} className="truncate text-[15px] font-semibold leading-5 hover:underline">
            {post.author_name}
          </Link>
          {post.editorial || post.demo ? (
            <span className="shrink-0 text-[12px] font-medium leading-5 text-neutral-400">示意</span>
          ) : null}
          {post.anonymous ? (
            <span className="shrink-0 text-[12px] font-medium leading-5 text-neutral-400">匿名</span>
          ) : null}
          {meta ? <span className="min-w-0 truncate text-[13px] leading-5 text-neutral-400">{meta}</span> : null}
          <span className="ml-auto shrink-0 text-[13px] tabular-nums text-neutral-400">{ago(post.created_at)}</span>
        </div>

        <div className="mt-1.5">
          {linked ? (
            <Link href={`/tongjie/p/${post.id}`} className="block">
              {text}
            </Link>
          ) : (
            text
          )}
        </div>

        {post.score && Object.keys(post.score).length > 0 ? (
          <p className="mt-2 text-[13px] tabular-nums text-neutral-600 dark:text-neutral-300">
            {Object.entries(post.score)
              .map(([subject, value]) => `${subject} ${value}`)
              .join(" · ")}
          </p>
        ) : null}

        {post.board || post.highlight || kindLabel || post.topic || (post.hashtags && post.hashtags.length > 0) ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {kindLabel ? <Tag>{kindLabel}</Tag> : null}
            {post.topic ? <Tag tone="warm">{post.topic}</Tag> : null}
            {post.board ? (
              <Link href={`/tongjie?board=${encodeURIComponent(post.board)}`} className="rounded-full transition active:scale-95">
                <Tag tone="accent">{post.board}</Tag>
              </Link>
            ) : null}
            {post.highlight ? <Tag tone="warm">{post.highlight}</Tag> : null}
            {post.exam_year ? <Tag>{post.exam_year} 年</Tag> : null}
            {post.question_no ? <Tag>第 {post.question_no} 題</Tag> : null}
            {(post.hashtags || []).map((tag) => (
              <Link key={tag} href={`/tongjie/discuss?hashtag=${encodeURIComponent(tag)}`} className="rounded-full">
                <Tag tone="accent">#{tag}</Tag>
              </Link>
            ))}
          </div>
        ) : null}

        {post.book ? (
          <Link
            href={`/tongjie/books/${post.book.id}`}
            className="group mt-3 flex items-center gap-3.5 rounded-xl bg-neutral-50 px-3 py-2.5 transition duration-150 hover:bg-neutral-100/90 active:scale-[0.99] dark:bg-white/[0.04] dark:hover:bg-white/[0.06]"
          >
            <BookCover
              title={post.book.title}
              publisher={post.book.publisher}
              subject={post.book.subject}
              palette={post.book.palette}
              cover={post.book.cover}
              className="w-[52px]"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-medium leading-4 text-accent-700 dark:text-accent-300">{post.book.subject}，書榜</span>
              <span className="mt-1 line-clamp-2 block text-[14.5px] font-semibold leading-5">{post.book.title}</span>
              <span className="mt-1 block truncate text-[12.5px] leading-5 text-neutral-500">
                {post.book.publisher}
                {post.book.audience ? ` · ${post.book.audience}` : ""}
              </span>
              <span className="mt-1.5 flex items-center gap-1 text-[12.5px] tabular-nums text-neutral-600 dark:text-neutral-300">
                {post.book.votes > 0 ? (
                  <>
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-semibold">{post.book.average?.toFixed(1)}</span>
                    <span className="text-neutral-500">· {post.book.votes} 人評過</span>
                  </>
                ) : (
                  <span className="text-neutral-500">還沒有人評</span>
                )}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300 dark:text-neutral-600" />
          </Link>
        ) : null}

        <div className="-ml-2.5 mt-2 flex items-center gap-0.5 text-neutral-500">
          <button
            type="button"
            onClick={() => onLike?.(post)}
            className={cn(
              ACTION,
              post.liked ? "text-rose-500" : "hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            )}
            aria-label="覺得有用"
            aria-pressed={post.liked}
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.75} fill={post.liked ? "currentColor" : "none"} />
            <span className="min-w-[0.5rem]">{post.like_count || ""}</span>
          </button>
          <Link
            href={`/tongjie/p/${post.id}`}
            className={cn(ACTION, "hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-white/[0.07] dark:hover:text-white")}
            aria-label="留言"
          >
            <MessageCircle className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span className="min-w-[0.5rem]">{post.comment_count || ""}</span>
          </Link>
          <button
            type="button"
            className={cn(ACTION, copied ? "text-accent-600 dark:text-accent-300" : "hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-white/[0.07] dark:hover:text-white")}
            aria-label="分享"
            onClick={() => {
              const url = `${window.location.origin}/tongjie/p/${post.id}`;
              void navigator.clipboard?.writeText(url);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }}
          >
            {copied ? <Check className="h-[18px] w-[18px]" strokeWidth={2} /> : <Send className="h-[18px] w-[18px]" strokeWidth={1.75} />}
            {copied ? <span>已複製連結</span> : null}
          </button>
          <button
            type="button"
            className={cn(
              ACTION,
              "ml-auto",
              saved ? "text-accent-600 dark:text-accent-300" : "hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-white/[0.07] dark:hover:text-white"
            )}
            aria-label={saved ? "取消收藏" : "收藏"}
            aria-pressed={saved}
            onClick={() => {
              if (user) {
                void toggleBookmarkApi(post.id)
                  .then((next) => setSaved(next.bookmarked))
                  .catch(() => setSaved(toggleBookmark(post.id)));
                return;
              }
              setSaved(toggleBookmark(post.id));
            }}
          >
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={1.75} fill={saved ? "currentColor" : "none"} />
          </button>
          {user && detail ? (
            <button
              type="button"
              className={cn(ACTION, "text-[12px]", reported ? "text-neutral-400" : "hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-white/[0.07]")}
              onClick={() => {
                const reason = window.prompt("檢舉原因");
                if (!reason?.trim()) return;
                void reportContent({ target_type: "post", target_id: post.id, reason: reason.trim() })
                  .then(() => setReported(true))
                  .catch(() => undefined);
              }}
            >
              {reported ? "已檢舉" : "檢舉"}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
});

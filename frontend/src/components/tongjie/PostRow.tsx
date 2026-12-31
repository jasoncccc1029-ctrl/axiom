"use client";

import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, ChevronRight, Heart, MessageCircle, MoreHorizontal, Pencil, Send, Star, Trash2 } from "lucide-react";
import { Avatar } from "@/components/tongjie/Avatar";
import { BookCover } from "@/components/tongjie/BookCover";
import { Composer } from "@/components/tongjie/Composer";
import { ConfirmDelete } from "@/components/tongjie/ConfirmDelete";
import { useToast } from "@/components/ui/Toast";
import { LINE, Tag } from "@/components/tongjie/ui";
import { ago, deletePost, formatWhen, type CommunityPost } from "@/lib/community";
import { reportContent, toggleBookmarkApi } from "@/lib/cohort";
import { isBookmarked, toggleBookmark } from "@/lib/tongjie-bookmarks";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ACTION =
  "inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums transition duration-150 active:scale-90";

export const PostRow = memo(function PostRow({
  post: original,
  onLike,
  onChange,
  onDelete,
  linked = true,
  detail = false,
}: {
  post: CommunityPost;
  onLike?: (post: CommunityPost) => void;
  onChange?: (post: CommunityPost) => void;
  onDelete?: (id: number) => void;
  linked?: boolean;
  detail?: boolean;
}) {
  const { user } = useAuth();
  const toast = useToast();
  // Lists keep their own copies, so the row remembers edits and deletion itself.
  const [edits, setEdits] = useState<Partial<CommunityPost> | null>(null);
  const [removed, setRemoved] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const post: CommunityPost = edits ? { ...original, ...edits } : original;
  const canManage = Boolean(user && post.mine && post.author_id === user.id && !post.editorial);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  function applyEdit(next: CommunityPost) {
    const { kind, board, title, body, highlight, book_id, book, hashtags, exam_year, question_no, exam_type, score, edited_at } = next;
    setEdits({ kind, board, title, body, highlight, book_id, book, hashtags, exam_year, question_no, exam_type, score, edited_at });
    onChange?.(next);
  }

  async function remove() {
    await deletePost(post.id);
    setConfirming(false);
    setRemoved(true);
    toast.push("已刪除貼文", "success");
    onDelete?.(post.id);
  }
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(Boolean(post.bookmarked));
  const [reported, setReported] = useState(false);
  const anonymous = Boolean(post.anonymous) && !post.mine;
  const profileHref = anonymous ? `/tongjie/p/${post.id}` : `/tongjie/u/${post.author_handle || post.author_id}`;
  const meta = anonymous
    ? ""
    : [post.author_handle || "", post.author_grade, post.author_city].filter(Boolean).join(" · ");
  const showBoard = Boolean(post.board) && !post.book;
  const hashtags = post.hashtags || [];
  // The header already says the post is anonymous.
  const topicTag = post.anonymous && post.topic === "匿名" ? "" : post.topic;
  const showTags = Boolean(
    showBoard || post.highlight || topicTag || post.exam_year || post.question_no || hashtags.length
  );

  useEffect(() => {
    setSaved(Boolean(post.bookmarked) || isBookmarked(post.id));
  }, [post.id, post.bookmarked]);

  if (removed) return null;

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
          {post.anonymous && !anonymous ? (
            <span className="shrink-0 text-[12px] font-medium leading-5 text-neutral-400">匿名</span>
          ) : null}
          {meta ? <span className="min-w-0 truncate text-[13px] leading-5 text-neutral-400">{meta}</span> : null}
          <span className="ml-auto shrink-0 text-[13px] tabular-nums text-neutral-400">
            {post.edited_at ? <span title={`編輯於 ${formatWhen(post.edited_at)}`}>已編輯 · </span> : null}
            {ago(post.created_at)}
          </span>
          {canManage ? (
            <div ref={menuRef} className="relative -my-1.5 -mr-2 shrink-0 self-center">
              <button
                type="button"
                aria-label="貼文選項"
                aria-haspopup="menu"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-white/[0.07] dark:hover:text-white"
              >
                <MoreHorizontal className="h-[18px] w-[18px]" />
              </button>
              {menu ? (
                <div role="menu" className={cn("absolute right-0 top-9 z-20 w-32 overflow-hidden rounded-xl border bg-white py-1 shadow-lg dark:bg-[#1a1e24]", LINE)}>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[14px] hover:bg-neutral-100 dark:hover:bg-white/[0.07]"
                    onClick={() => {
                      setMenu(false);
                      setEditing(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    編輯
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[14px] text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    onClick={() => {
                      setMenu(false);
                      setConfirming(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    刪除
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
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

        {showTags ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {topicTag ? <Tag tone="warm">{topicTag}</Tag> : null}
            {showBoard ? (
              <Link href={`/tongjie?board=${encodeURIComponent(post.board)}`} className="rounded-full transition active:scale-95">
                <Tag tone="accent">{post.board}</Tag>
              </Link>
            ) : null}
            {post.highlight ? <Tag tone="warm">{post.highlight}</Tag> : null}
            {post.exam_year ? <Tag>{post.exam_year} 年</Tag> : null}
            {post.question_no ? <Tag>第 {post.question_no} 題</Tag> : null}
            {hashtags.map((tag) => (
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
          {user && detail && !canManage ? (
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
      {editing ? (
        <Composer open onClose={() => setEditing(false)} onPosted={() => undefined} editing={{ post, onSaved: applyEdit }} />
      ) : null}
      {confirming ? (
        <ConfirmDelete
          title="刪除這則貼文？"
          hint="貼文和底下的留言都會一起刪除，無法復原。"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </article>
  );
});

"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth";
import { BOARDS, createPost, EXAM_TYPES, listBooks, POST_TOPICS, SUBJECTS, updatePost, type Book, type CommunityPost } from "@/lib/community";
import { Avatar } from "@/components/tongjie/Avatar";
import { btn, Button, Chip, FIELD_BOX, LINE } from "@/components/tongjie/ui";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

const KINDS = [
  { id: "checkin", label: "打卡" },
  { id: "question", label: "提問" },
  { id: "board", label: "討論" },
  { id: "advice", label: "學長姐" },
] as const;

/** Tags written in the body are collected again on save, so the field only holds the extra ones. */
function extraHashtags(post: CommunityPost): string {
  const inline = new Set(Array.from(post.body.matchAll(/#([^\s#]{1,20})/g), (match) => match[1].trim()));
  return (post.hashtags || []).filter((tag) => !inline.has(tag)).join(",");
}

export function Composer({
  open,
  onClose,
  onPosted,
  defaults,
  editing,
}: {
  open: boolean;
  editing?: { post: CommunityPost; onSaved: (post: CommunityPost) => void };
  onClose: () => void;
  onPosted: () => void;
  defaults?: {
    topic?: string;
    anonymous?: boolean;
    exam_year?: string;
    question_no?: string;
    board?: string;
    returnTo?: string;
    group_id?: number;
  };
}) {
  const { user } = useAuth();
  const toast = useToast();
  const source = editing?.post;
  const sourceScores = Object.entries(source?.score || {});
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>(source?.kind || "question");
  const [board, setBoard] = useState(source?.board || "數學A");
  const [body, setBody] = useState(source?.body || "");
  const [highlight, setHighlight] = useState(source?.highlight || "");
  const [bookId, setBookId] = useState<number | "">(source?.book_id ?? "");
  const [books, setBooks] = useState<Book[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState(source?.topic || defaults?.topic || "");
  const [anonymous, setAnonymous] = useState(Boolean(source?.anonymous || defaults?.anonymous || defaults?.topic === "成績" || defaults?.topic === "匿名"));
  const [hashtags, setHashtags] = useState(source ? extraHashtags(source) : "");
  const [examYear, setExamYear] = useState(source?.exam_year || defaults?.exam_year || "");
  const [questionNo, setQuestionNo] = useState(source?.question_no || "");
  const [examType, setExamType] = useState(source?.exam_type || "");
  const [scoreSubject, setScoreSubject] = useState(sourceScores[0]?.[0] || "數學A");
  const [scoreValue, setScoreValue] = useState(sourceScores[0] ? String(sourceScores[0][1]) : "");
  const isEditing = Boolean(source);

  useEffect(() => {
    if (!open) return;
    if (isEditing) {
      void listBooks().then(setBooks).catch(() => setBooks([]));
      return;
    }
    setTopic(defaults?.topic || "");
    setAnonymous(Boolean(defaults?.anonymous || defaults?.topic === "成績" || defaults?.topic === "匿名"));
    setExamYear(defaults?.exam_year || "");
    if (defaults?.question_no) setQuestionNo(defaults.question_no);
    if (defaults?.board) setBoard(defaults.board);
    void listBooks().then(setBooks).catch(() => setBooks([]));
  }, [open, isEditing, defaults?.topic, defaults?.anonymous, defaults?.exam_year, defaults?.question_no, defaults?.board]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    const scoreText = scoreValue.trim();
    const scoreNumber = Number(scoreText);
    if (topic === "成績") {
      if (!scoreText) {
        setError("請填寫級分");
        return;
      }
      if (!/^\d+(\.\d+)?$/.test(scoreText) || scoreNumber > 75) {
        setError("級分請填 0 到 75 之間的數字");
        return;
      }
    }
    setSending(true);
    setError(null);
    try {
      if (editing) {
        const saved = await updatePost(editing.post.id, {
          kind,
          board,
          body: text,
          highlight: kind === "advice" || editing.post.highlight ? highlight : "",
          book_id: bookId === "" ? null : bookId,
          hashtags,
          ...(topic === "考題" ? { exam_year: examYear, question_no: questionNo, exam_type: examType } : {}),
          ...(topic === "成績" ? { score: { ...Object.fromEntries(sourceScores.slice(1)), [scoreSubject]: scoreNumber } } : {}),
        });
        toast.push("已更新貼文", "success");
        editing.onSaved(saved);
        onClose();
        return;
      }
      await createPost({
        kind,
        board,
        title: text.split("\n")[0].slice(0, 40),
        body: text,
        highlight: kind === "advice" ? highlight : "",
        book_id: bookId === "" ? null : bookId,
        anonymous,
        hashtags,
        topic,
        exam_year: examYear,
        question_no: questionNo,
        exam_type: topic === "考題" ? examType : "",
        score: topic === "成績" ? { [scoreSubject]: scoreNumber } : undefined,
        group_id: defaults?.group_id ?? null,
      });
      setBody("");
      setHighlight("");
      setBookId("");
      setScoreValue("");
      setExamType("");
      toast.push("已發布到社群", "success");
      onPosted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "發不出去");
    } finally {
      setSending(false);
    }
  }

  const host = typeof document !== "undefined" ? document.querySelector<HTMLElement>(".tj") : null;
  const sheet = (
    <div
      className="tj-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-neutral-950/40 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className={cn(
          "tj-sheet max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[24px] border bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-neutral-950 dark:bg-[#12151a] dark:text-white sm:rounded-3xl sm:pb-4",
          LINE
        )}
      >
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-neutral-200 dark:bg-white/15 sm:hidden" />
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 rounded-full px-3 py-1.5 text-[15px] text-neutral-500 transition hover:bg-neutral-100 active:scale-95 dark:hover:bg-white/[0.07]"
          >
            取消
          </button>
          <p className="text-[16px] font-semibold">{isEditing ? "編輯貼文" : "新貼文"}</p>
          <Button type="submit" variant="accent" size="sm" disabled={sending || !user || !body.trim()}>
            {isEditing ? (sending ? "儲存中" : "儲存") : sending ? "發布中" : "發布"}
          </Button>
        </div>
        {!user ? (
          <div className="py-8 text-center">
            <p className="text-[15px] leading-6 text-neutral-600 dark:text-neutral-300">登入後才能發文。</p>
            <Link href={defaults?.returnTo ? `/login?next=${encodeURIComponent(defaults.returnTo)}` : "/login?next=/tongjie"} className={btn("accent", "md", "mt-4")}>
              登入
            </Link>
          </div>
        ) : (
          <>
            <div className="flex gap-3">
              <Avatar name={user.name} hue={220} />
              <textarea
                autoFocus
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={kind === "checkin" ? "今天實際做了什麼？" : kind === "question" ? "你卡在哪一步？" : "寫給還在準備的人"}
                rows={5}
                className="min-h-32 flex-1 resize-none bg-transparent pt-2 text-[16px] leading-[1.7] outline-none placeholder:text-neutral-400"
              />
            </div>
            <div className={cn("mt-3 flex flex-wrap gap-1.5 border-t pt-3", LINE)}>
              {KINDS.map((item) => (
                <Chip key={item.id} active={kind === item.id} tone="accent" onClick={() => setKind(item.id)}>
                  {item.label}
                </Chip>
              ))}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <select value={board} onChange={(e) => setBoard(e.target.value)} className={FIELD_BOX} aria-label="科目">
                {BOARDS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value ? Number(e.target.value) : "")}
                className={FIELD_BOX}
                aria-label="參考書"
              >
                <option value="">不附參考書</option>
                {source?.book && !books.some((book) => book.id === source.book?.id) ? (
                  <option value={source.book.id}>
                    {source.book.subject} · {source.book.title}
                  </option>
                ) : null}
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.subject} · {book.title}
                  </option>
                ))}
              </select>
            </div>
            {kind === "advice" || source?.highlight ? (
              <input
                value={highlight}
                onChange={(e) => setHighlight(e.target.value)}
                placeholder="結果，例如 數學A 11。可以不填。"
                className={cn(FIELD_BOX, "mt-2")}
              />
            ) : null}
            {isEditing ? (
              <p className="mt-3 text-[13px] leading-5 text-neutral-500">
                {[topic && `主題：${topic}`, anonymous ? "匿名貼文" : "公開貼文"].filter(Boolean).join(" · ")}。主題和匿名設定發布後不能更改。
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {POST_TOPICS.map((item) => (
                  <Chip key={item} active={topic === item} onClick={() => {
                    setTopic(topic === item ? "" : item);
                    setError(null);
                  }}>
                    {item}
                  </Chip>
                ))}
              </div>
            )}
            <input
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="標籤，例如 模考,錯題"
              className={cn(FIELD_BOX, "mt-2")}
            />
            {isEditing ? null : (
              <label className="mt-2 flex items-center gap-2 text-[13px] text-neutral-600 dark:text-neutral-300">
                <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
                匿名發布。別人看不到你的名字，檢舉時系統仍知道作者。
              </label>
            )}
            {topic === "成績" ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <select value={scoreSubject} onChange={(e) => setScoreSubject(e.target.value)} className={FIELD_BOX} aria-label="成績科目">
                  {Array.from(new Set<string>([...SUBJECTS, ...sourceScores.slice(0, 1).map(([item]) => item)])).map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <input
                  value={scoreValue}
                  onChange={(e) => {
                    setScoreValue(e.target.value);
                    setError(null);
                  }}
                  placeholder="級分，例如 12"
                  aria-label="級分"
                  className={FIELD_BOX}
                  inputMode="decimal"
                />
              </div>
            ) : null}
            {topic === "考題" ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <input value={examYear} onChange={(e) => setExamYear(e.target.value)} placeholder="年度，例如 115" className={FIELD_BOX} />
                <input value={questionNo} onChange={(e) => setQuestionNo(e.target.value)} placeholder="題號" className={FIELD_BOX} />
                <select value={examType} onChange={(e) => setExamType(e.target.value)} className={FIELD_BOX} aria-label="題型">
                  <option value="">不指定題型</option>
                  {EXAM_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {error ? <p role="alert" className="mt-2 text-[13px] text-red-600 dark:text-red-400">{error}</p> : null}
          </>
        )}
      </form>
    </div>
  );
  return host ? createPortal(sheet, host) : sheet;
}

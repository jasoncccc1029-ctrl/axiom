"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth";
import { BOARDS, createPost, listBooks, POST_TOPICS, SUBJECTS, type Book } from "@/lib/community";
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

export function Composer({
  open,
  onClose,
  onPosted,
  defaults,
}: {
  open: boolean;
  onClose: () => void;
  onPosted: () => void;
  defaults?: {
    topic?: string;
    anonymous?: boolean;
    exam_year?: string;
    group_id?: number;
  };
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("question");
  const [board, setBoard] = useState("數學A");
  const [body, setBody] = useState("");
  const [highlight, setHighlight] = useState("");
  const [bookId, setBookId] = useState<number | "">("");
  const [books, setBooks] = useState<Book[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState(defaults?.topic || "");
  const [anonymous, setAnonymous] = useState(Boolean(defaults?.anonymous || defaults?.topic === "成績" || defaults?.topic === "匿名"));
  const [hashtags, setHashtags] = useState("");
  const [examYear, setExamYear] = useState(defaults?.exam_year || "");
  const [questionNo, setQuestionNo] = useState("");
  const [examType, setExamType] = useState("");
  const [scoreSubject, setScoreSubject] = useState("數學A");
  const [scoreValue, setScoreValue] = useState("");

  useEffect(() => {
    if (!open) return;
    setTopic(defaults?.topic || "");
    setAnonymous(Boolean(defaults?.anonymous || defaults?.topic === "成績" || defaults?.topic === "匿名"));
    setExamYear(defaults?.exam_year || "");
    void listBooks().then(setBooks).catch(() => setBooks([]));
  }, [open, defaults?.topic, defaults?.anonymous, defaults?.exam_year]);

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
    setSending(true);
    setError(null);
    try {
      const scoreNumber = Number(scoreValue);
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
        exam_type: examType,
        score: topic === "成績" && Number.isFinite(scoreNumber) ? { [scoreSubject]: scoreNumber } : undefined,
        group_id: defaults?.group_id ?? null,
      });
      setBody("");
      setHighlight("");
      setBookId("");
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
          "tj-sheet w-full max-w-lg rounded-t-[24px] border bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-neutral-950 dark:bg-[#12151a] dark:text-white sm:rounded-3xl sm:pb-4",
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
          <p className="text-[16px] font-semibold">新貼文</p>
          <Button type="submit" variant="accent" size="sm" disabled={sending || !user || !body.trim()}>
            {sending ? "發布中" : "發布"}
          </Button>
        </div>
        {!user ? (
          <div className="py-8 text-center">
            <p className="text-[15px] leading-6 text-neutral-600 dark:text-neutral-300">登入後才能發文。</p>
            <Link href="/login?next=/tongjie" className={btn("accent", "md", "mt-4")}>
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
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.subject} · {book.title}
                  </option>
                ))}
              </select>
            </div>
            {kind === "advice" ? (
              <input
                value={highlight}
                onChange={(e) => setHighlight(e.target.value)}
                placeholder="結果，例如 數學A 11。可以不填。"
                className={cn(FIELD_BOX, "mt-2")}
              />
            ) : null}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {POST_TOPICS.map((item) => (
                <Chip key={item} active={topic === item} onClick={() => setTopic(topic === item ? "" : item)}>
                  {item}
                </Chip>
              ))}
            </div>
            <input
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="標籤，例如 模考,錯題"
              className={cn(FIELD_BOX, "mt-2")}
            />
            <label className="mt-2 flex items-center gap-2 text-[13px] text-neutral-600 dark:text-neutral-300">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              匿名發布。別人看不到你的名字，檢舉時系統仍知道作者。
            </label>
            {topic === "成績" ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <select value={scoreSubject} onChange={(e) => setScoreSubject(e.target.value)} className={FIELD_BOX} aria-label="成績科目">
                  {SUBJECTS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <input
                  value={scoreValue}
                  onChange={(e) => setScoreValue(e.target.value)}
                  placeholder="級分，例如 12"
                  className={FIELD_BOX}
                  inputMode="decimal"
                />
              </div>
            ) : null}
            {topic === "考題" ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <input value={examYear} onChange={(e) => setExamYear(e.target.value)} placeholder="年度，例如 115" className={FIELD_BOX} />
                <input value={questionNo} onChange={(e) => setQuestionNo(e.target.value)} placeholder="題號" className={FIELD_BOX} />
                <input value={examType} onChange={(e) => setExamType(e.target.value)} placeholder="題型，例如 選填" className={FIELD_BOX} />
              </div>
            ) : null}
            {error ? <p className="mt-2 text-[13px] text-red-600 dark:text-red-400">{error}</p> : null}
          </>
        )}
      </form>
    </div>
  );
  return host ? createPortal(sheet, host) : sheet;
}

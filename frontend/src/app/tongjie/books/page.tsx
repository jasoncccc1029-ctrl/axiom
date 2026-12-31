"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { BookCover } from "@/components/tongjie/BookCover";
import { useTongjieChrome } from "@/components/tongjie/chrome";
import { Chip, ChipRow, EmptyState, GLASS, HeaderCollapseButton, LINE, StickyHeader, Tabs } from "@/components/tongjie/ui";
import { byExpertRank, bySoldRank, listBooks, readSessionJson, shopeeBuyUrl, SUBJECTS, writeSessionJson, type Book } from "@/lib/community";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ExternalLink, LibraryBig } from "lucide-react";

const LISTS = [
  { id: "all", label: "總榜", hint: "學測用書放在一起比", match: (b: Book) => b.stage !== "在校" },
  { id: "review", label: "總複習", hint: "講義和整理型的書", match: (b: Book) => b.stage === "總複習" },
  { id: "mock", label: "模擬題本", hint: "整份模擬卷和題本", match: (b: Book) => b.stage === "題本" },
  { id: "tool", label: "單字・基礎", hint: "單字、文法、打基礎", match: (b: Book) => b.stage === "基礎" || b.stage === "工具書" },
  { id: "school", label: "在校", hint: "高一到高三的月考、自修、評量", match: (b: Book) => b.stage === "在校" },
] as const;

const GRADES = ["全部", "高一", "高二", "高三", "選修"] as const;

// 書名裡寫「高一至高三」「高二至高三」的書，三個年級各出現一次
function inGrade(title: string, grade: string) {
  if (grade === "全部") return true;
  if (grade === "選修") return title.includes("選修");
  const order = ["高一", "高二", "高三"];
  const range = title.match(/(高[一二三])至(高[一二三])/);
  if (range) return order.indexOf(grade) >= order.indexOf(range[1]) && order.indexOf(grade) <= order.indexOf(range[2]);
  return title.includes(grade);
}

const RANK_TONE = [
  { text: "text-neutral-950 dark:text-white", bar: "from-blue-500 to-blue-600" },
  { text: "text-neutral-700 dark:text-neutral-200", bar: "from-blue-400 to-blue-500" },
  { text: "text-neutral-600 dark:text-neutral-300", bar: "from-blue-300 to-blue-500" },
];

function fmtSold(n: number) {
  return n >= 10000 ? `${n / 10000}萬+` : `${n.toLocaleString()}+`;
}

function soldLabel(book: Book) {
  return book.sold ? `蝦皮已售 ${fmtSold(book.sold)}` : "尚無已售資料";
}

type ListId = (typeof LISTS)[number]["id"];

function RecBadge({ book }: { book: Book }) {
  if (book.rec_avoid) {
    return <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">避雷</span>;
  }
  if (!book.rec_label) return null;
  return <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">{book.rec_label}</span>;
}

function ShopeeBuy({ book, compact = false }: { book: Book; compact?: boolean }) {
  return (
    <a
      href={shopeeBuyUrl(book)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-500 font-semibold text-white transition duration-150 hover:bg-orange-600 active:scale-95",
        compact ? "px-2.5 py-1 text-[11.5px]" : "px-3 py-1.5 text-[12.5px]"
      )}
    >
      蝦皮購買
      <ExternalLink className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
    </a>
  );
}

function Podium({ books, hot }: { books: Book[]; hot: boolean }) {
  return (
    <section className={cn("border-b px-4 py-5", LINE)}>
      <p className="text-[12px] font-medium tracking-wide text-neutral-500">{hot ? "熱銷前三" : "目前前三"}</p>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {books.slice(0, 3).map((book, index) => (
          <div key={book.id} className="min-w-0">
            <Link href={`/tongjie/books/${book.id}`} className="group block min-w-0">
              <div className="relative overflow-visible">
                <BookCover title={book.title} publisher={book.publisher} subject={book.subject} palette={book.palette} cover={book.cover} className="w-full" />
                <span className="absolute left-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[12px] font-semibold text-neutral-950 shadow-sm dark:bg-neutral-900 dark:text-white">
                  {index + 1}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-[12.5px] font-semibold leading-4">{book.title}</p>
              <p className="mt-1 text-[12px] tabular-nums text-neutral-500">
                {hot ? soldLabel(book) : book.rec_avoid ? "避雷" : book.rec_label || (book.average != null ? `${book.average.toFixed(1)} 分` : "尚未評分")}
              </p>
            </Link>
            <div className="mt-2">
              <ShopeeBuy book={book} compact />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Row({ book, rank, hot }: { book: Book; rank: number | null; hot: boolean }) {
  const tone = rank !== null && rank <= 3 ? RANK_TONE[rank - 1] : null;
  const pct = book.average ? Math.max(4, (book.average / 5) * 100) : 0;
  return (
    <li className={cn("border-t", LINE)}>
      <div className="flex gap-3.5 px-4 py-4 transition-colors duration-150 hover:bg-neutral-50 dark:hover:bg-white/[0.03]">
        <Link href={`/tongjie/books/${book.id}`} className="flex min-w-0 flex-1 gap-3.5 overflow-visible">
          <span
            className={`w-7 shrink-0 pt-1 text-center font-mono text-[18px] font-bold tabular-nums ${tone ? tone.text : "text-neutral-300 dark:text-neutral-700"}`}
          >
            {rank ?? "–"}
          </span>
          <BookCover title={book.title} publisher={book.publisher} subject={book.subject} palette={book.palette} cover={book.cover} className="w-14" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] text-neutral-500">
              {book.subject} · {book.publisher} · {book.stage}
            </span>
            <span className="mt-0.5 line-clamp-2 block text-[15px] font-semibold leading-5">{book.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              <RecBadge book={book} />
            </span>
            <span className="mt-1 line-clamp-2 block text-[12.5px] leading-5 text-neutral-500">{book.rec_blurb || book.audience || book.blurb}</span>
            {hot ? (
              <span className="mt-2 flex items-center gap-2 text-[12.5px]">
                <span className="rounded-full bg-orange-500/10 px-2 py-0.5 font-semibold text-orange-500">{soldLabel(book)}</span>
                {book.votes > 0 ? <span className="font-mono tabular-nums text-neutral-500">{book.average?.toFixed(1)} 分 · {book.votes} 人</span> : null}
              </span>
            ) : book.votes > 0 ? (
              <span className="mt-2 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-white/[0.08]">
                  <span
                    className={`tj-bar block h-full rounded-full bg-gradient-to-r ${tone ? tone.bar : "from-blue-400 to-blue-600"}`}
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="font-mono text-[13px] font-semibold tabular-nums">{book.average?.toFixed(1)}</span>
                <span className="text-[11px] text-neutral-400">{book.votes} 人</span>
              </span>
            ) : book.sold ? (
              <span className="mt-2 text-[11px] text-orange-500">蝦皮已售 {fmtSold(book.sold)}</span>
            ) : null}
          </span>
        </Link>
        <div className="flex shrink-0 items-start pt-1">
          <ShopeeBuy book={book} compact />
        </div>
      </div>
    </li>
  );
}

function BookRankInner() {
  const { t } = useI18n();
  const params = useSearchParams();
  const router = useRouter();
  const [all, setAll] = useState<Book[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);

  const listParam = params.get("list") || "all";
  const list: ListId = LISTS.some((item) => item.id === listParam) ? (listParam as ListId) : "all";
  const subjectParam = params.get("subject") || "全部";
  const subject = subjectParam === "全部" || (SUBJECTS as readonly string[]).includes(subjectParam) ? subjectParam : "全部";
  const gradeParam = params.get("grade") || "全部";
  const grade = (GRADES as readonly string[]).includes(gradeParam) ? gradeParam : "全部";
  const hot = params.get("sort") !== "rec";
  const { headerCollapsed, toggleHeader } = useTongjieChrome();

  function patchQuery(next: { list?: ListId; subject?: string; grade?: string; hot?: boolean }) {
    const query = new URLSearchParams(params.toString());
    const nextList = next.list ?? list;
    const nextSubject = next.subject ?? subject;
    const nextGrade = next.grade ?? grade;
    const nextHot = next.hot ?? hot;
    if (nextList === "all") query.delete("list");
    else query.set("list", nextList);
    if (nextSubject === "全部") query.delete("subject");
    else query.set("subject", nextSubject);
    if (nextList !== "school" || nextGrade === "全部") query.delete("grade");
    else query.set("grade", nextGrade);
    if (nextHot) query.delete("sort");
    else query.set("sort", "rec");
    const qs = query.toString();
    router.replace(qs ? `/tongjie/books?${qs}` : "/tongjie/books", { scroll: false });
  }

  useEffect(() => {
    const cached = readSessionJson<Book[]>("axiom_books_v1");
    if (cached && cached.length > 0) setAll(cached);
    void listBooks()
      .then((rows) => {
        setAll(rows);
        writeSessionJson("axiom_books_v1", rows);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "載入失敗"));
  }, []);

  const active = LISTS.find((item) => item.id === list) ?? LISTS[0];
  const shown = useMemo(() => {
    if (!all) return [];
    return all
      .filter((book) => active.match(book) && (subject === "全部" || book.subject === subject) && (active.id !== "school" || inGrade(book.title, grade)))
      .sort(byExpertRank);
  }, [all, active, subject, grade]);

  useEffect(() => {
    setVisibleCount(24);
  }, [list, subject, grade, hot]);
  const hotList = useMemo(() => [...shown].sort(bySoldRank), [shown]);
  const ranked = hot ? hotList : shown;
  const fresh: Book[] = [];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <StickyHeader className={cn(LINE, GLASS)}>
        <div className={cn("px-4", headerCollapsed ? "pb-1 pt-2.5" : "pb-1 pt-3.5")}>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[19px] font-semibold leading-6 tracking-tight">{t("nav.books")}</h1>
            <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              aria-label={t("nav.axiomHome")}
              title={t("nav.axiomHome")}
              className="flex h-9 w-9 items-center justify-center rounded-full transition duration-150 hover:bg-neutral-100 active:scale-90 dark:hover:bg-white/[0.07] md:hidden"
            >
              <AxiomMark size={22} />
            </Link>
            {all ? (
            <>
              <div className="flex rounded-full bg-neutral-100 p-0.5 text-[12.5px] dark:bg-white/[0.07]">
                <button type="button" onClick={() => patchQuery({ hot: true })} className={`rounded-full px-3 py-1 transition duration-150 active:scale-95 ${hot ? "bg-white font-semibold text-orange-500 shadow-sm dark:bg-white/15" : "text-neutral-500"}`}>
                  熱銷
                </button>
                <button type="button" onClick={() => patchQuery({ hot: false })} className={`rounded-full px-3 py-1 transition duration-150 active:scale-95 ${!hot ? "bg-white font-semibold shadow-sm dark:bg-white/15" : "text-neutral-500"}`}>
                  推薦
                </button>
              </div>
              <p className="hidden font-mono text-[12px] tabular-nums text-neutral-400 sm:block">{ranked.length} 本</p>
            </>
            ) : null}
            <HeaderCollapseButton />
            </div>
          </div>
          {!headerCollapsed ? (
            <p className="mt-1 text-[12.5px] leading-5 text-neutral-500">{hot ? "依蝦皮已售數量排，只是參考。" : "依書單星等排。"}</p>
          ) : null}
        </div>
        <Tabs compact className="mt-1" items={LISTS} value={list} onChange={(id) => patchQuery({ list: id })} />
        {!headerCollapsed ? (
          <>
            {list === "school" ? (
              <ChipRow className="pb-0">
                {GRADES.map((name) => (
                  <Chip key={name} active={grade === name} onClick={() => patchQuery({ grade: name })}>
                    {name}
                  </Chip>
                ))}
              </ChipRow>
            ) : null}
            <ChipRow>
              {["全部", ...SUBJECTS].map((name) => (
                <Chip key={name} active={subject === name} tone="accent" onClick={() => patchQuery({ subject: name })}>
                  {name}
                </Chip>
              ))}
            </ChipRow>
          </>
        ) : (
          <button
            type="button"
            onClick={toggleHeader}
            className="px-4 pb-2 text-left text-[12.5px] text-neutral-500 transition hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            {subject !== "全部" || (list === "school" && grade !== "全部")
              ? `篩選 · ${[list === "school" && grade !== "全部" ? grade : "", subject !== "全部" ? subject : ""].filter(Boolean).join(" · ")}`
              : "篩選"}
          </button>
        )}
      </StickyHeader>

      {error ? <p className="px-4 py-6 text-red-600">{error}</p> : null}
      {!all && !error ? (
        <div className="space-y-3 px-4 py-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="tj-skel h-24 rounded-2xl" />
          ))}
        </div>
      ) : null}

      {ranked.length > 0 ? <Podium books={ranked.slice(0, 3)} hot={hot} /> : null}

      {ranked.length > 3 ? (
        <ol>
          {ranked.slice(3, visibleCount).map((book, index) => (
            <Row key={book.id} book={book} rank={index + 4} hot={hot} />
          ))}
        </ol>
      ) : null}

      {ranked.length > visibleCount ? (
        <div className="px-4 py-6">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 24)}
            className="flex h-11 w-full items-center justify-center rounded-full border border-black/[0.08] bg-white text-[14px] font-semibold text-neutral-800 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-neutral-100"
          >
            再看 {Math.min(24, ranked.length - visibleCount)} 本
          </button>
        </div>
      ) : null}

      {fresh.length > 0 ? (
        <section>
          <h2 className={cn("border-t bg-neutral-50 px-4 py-2.5 text-[12.5px] font-semibold tracking-wide text-neutral-500 dark:bg-white/[0.03]", LINE)}>
            等你評分 · {fresh.length} 本
          </h2>
          <ol>
            {fresh.map((book) => (
              <Row key={book.id} book={book} rank={null} hot={hot} />
            ))}
          </ol>
        </section>
      ) : null}

      {all && shown.length === 0 ? <EmptyState icon={LibraryBig} title="這個分類還沒有書" hint="換個科目或分類看看。" /> : null}
    </div>
  );
}

export default function BookRankPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-3 px-4 py-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="tj-skel h-24 rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <BookRankInner />
    </Suspense>
  );
}

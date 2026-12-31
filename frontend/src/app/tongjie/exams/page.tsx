"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, ExternalLink, FileSearch, FolderOpen, Search } from "lucide-react";
import papers from "@/lib/ceec-papers.json";
import folders from "@/lib/mock-folders.json";
import mockFiles from "@/lib/mock-files.json";
import practice from "@/lib/practice-exams.json";
import Link from "next/link";
import { ScoreLog } from "@/components/tongjie/ScoreLog";
import { btn, CARD, Chip, ChipRow, EmptyState, FIELD, LINE, PageHeader, ROW_HOVER, Tabs } from "@/components/tongjie/ui";
import { listThreadPosts, SUBJECTS } from "@/lib/community";
import { useI18n } from "@/lib/i18n";
import { trackExamOpen } from "@/lib/usage";
import { cn } from "@/lib/utils";

type PaperFile = { label: string; ext: string; url: string };
type Paper = { year: string; subjects: { name: string; files: PaperFile[] }[] };
type DriveFile = { id: string; name: string; ext: string; group?: string };
type PracticeFile = { label: string; url: string; download: string };
type PracticeSubject = {
  id: string;
  name: string;
  minutes: number;
  score: number;
  sheet: PracticeFile;
  papers: { no: number; exam: PracticeFile; answer: PracticeFile }[];
};

const DRIVE_ROOT = "https://drive.google.com/drive/folders/1li7cmzCMYTE0HKneDxi2otTZ2BUCndJL";
const CEEC_PAGE = "https://www.ceec.edu.tw/xmfile?xsmsid=0J052424829869345634";
const TABS = ["歷屆試題", "模擬考", "成績"] as const;
const TAB_ITEMS = TABS.map((name) => ({ id: name, label: name }));
const SUBJECT_ORDER = ["國綜", "國文", "國寫", "英文", "數學A", "數學B", "數學", "社會", "自然"];
const PRACTICE_FILTERS = ["全部", "數學A", "自然", "英文"] as const;

function driveDownload(id: string) {
  return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
}

function driveFolder(id: string) {
  return `https://drive.google.com/drive/folders/${encodeURIComponent(id)}`;
}

function talkBoard(subject: string) {
  if (subject.startsWith("國")) return "國文";
  return (SUBJECTS as readonly string[]).includes(subject) ? subject : "";
}

function practiceHaystack(subject: PracticeSubject, paperNo?: number) {
  const round = paperNo ? `第${paperNo}回 第 ${paperNo} 回 ${String(paperNo).padStart(2, "0")}` : "答題卷";
  return `自編 練習 116 學測 模擬考 ${subject.name} ${round}`.toLowerCase();
}

export default function ExamsPage() {
  const { t } = useI18n();
  const data = papers as Paper[];
  const practiceData = practice as { title: string; note: string; subjects: PracticeSubject[] };
  const [tab, setTab] = useState<(typeof TABS)[number]>("歷屆試題");
  const [year, setYear] = useState(data[0]?.year ?? "");
  const [subject, setSubject] = useState("全部");
  const [mockQ, setMockQ] = useState("");
  const [mockPub, setMockPub] = useState("全部");
  const [practiceSubject, setPracticeSubject] = useState<(typeof PRACTICE_FILTERS)[number]>("全部");
  const [showOld, setShowOld] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [hasTalk, setHasTalk] = useState(false);
  const filesByFolder = mockFiles as Record<string, DriveFile[]>;

  useEffect(() => {
    void listThreadPosts({ topic: "考題" })
      .then((rows) => setHasTalk(rows.some((post) => post.topic === "考題")))
      .catch(() => setHasTalk(false));
  }, []);

  const talkParams = new URLSearchParams({ from: "exams" });
  if (tab === "歷屆試題") {
    if (year) talkParams.set("year", year);
    const board = talkBoard(subject);
    if (board) talkParams.set("board", board);
  }

  const recentYears = data.filter((item) => Number(item.year) >= 110);
  const olderYears = data.filter((item) => Number(item.year) < 110);
  const yearChips = showOld ? data : recentYears;
  const current = data.find((item) => item.year === year);
  const subjects = useMemo(() => {
    if (!current) return [];
    return [...current.subjects].sort(
      (a, b) => SUBJECT_ORDER.indexOf(a.name) - SUBJECT_ORDER.indexOf(b.name)
    );
  }, [current]);
  const shown = subject === "全部" ? subjects : subjects.filter((item) => item.name === subject);

  const mockGroups = useMemo(() => {
    if (mockPub === "自編") return [];
    const needle = mockQ.trim().toLowerCase();
    const rows = folders.filter((item) => {
      if (mockPub !== "全部" && !item.name.includes(mockPub)) return false;
      return !needle || item.name.toLowerCase().includes(needle);
    });
    const groups = new Map<string, typeof rows>();
    for (const item of rows) {
      const key = item.name.slice(0, 3);
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [mockQ, mockPub]);

  const practiceSubjects = useMemo(() => {
    if (mockPub !== "全部" && mockPub !== "自編") return [];
    const needle = mockQ.trim().toLowerCase();
    return practiceData.subjects
      .filter((item) => practiceSubject === "全部" || item.name === practiceSubject)
      .map((item) => {
        const papersShown = item.papers.filter((paper) => !needle || practiceHaystack(item, paper.no).includes(needle));
        const sheetShown = !needle || practiceHaystack(item).includes(needle) || papersShown.length > 0;
        return { ...item, papers: papersShown, sheetShown };
      })
      .filter((item) => item.papers.length > 0 || item.sheetShown);
  }, [mockPub, mockQ, practiceSubject, practiceData.subjects]);

  function toggleFolder(id: string) {
    setOpenId((current) => (current === id ? null : id));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("nav.examHall")} subtitle={t("page.examsSubtitle")}>
        <Tabs items={TAB_ITEMS} value={tab} onChange={setTab} />
        <div className="px-4 pb-3">
          <Link href={`/tongjie/exam-talk?${talkParams.toString()}`} className="text-[13px] text-accent-600 hover:underline">
            {hasTalk ? "去考題討論" : "有不會的題目？到考題討論發問"}
          </Link>
        </div>
      </PageHeader>

      {tab === "歷屆試題" ? (
        <div>
          <ChipRow className="pb-1.5">
            {yearChips.map((item) => (
              <Chip
                key={item.year}
                active={year === item.year}
                onClick={() => {
                  setYear(item.year);
                  setSubject("全部");
                }}
                className="tabular-nums"
              >
                {item.year} 學年
              </Chip>
            ))}
            {olderYears.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setShowOld((open) => {
                    if (open && olderYears.some((item) => item.year === year)) {
                      setYear(recentYears[0]?.year ?? year);
                      setSubject("全部");
                    }
                    return !open;
                  })
                }
                className="h-8 shrink-0 rounded-full px-3 text-[13px] text-neutral-500 underline decoration-neutral-300 underline-offset-4 transition hover:text-neutral-900 active:scale-95 dark:decoration-neutral-600 dark:hover:text-white"
              >
                {showOld ? "收合" : `更早 ${olderYears.length} 年`}
              </button>
            ) : null}
          </ChipRow>
          <ChipRow className="pt-0">
            {["全部", ...subjects.map((item) => item.name)].map((name) => (
              <Chip key={name} active={subject === name} tone="accent" onClick={() => setSubject(name)}>
                {name}
              </Chip>
            ))}
          </ChipRow>
          <div className="space-y-3 px-4 pb-2 pt-1">
            {shown.map((item) => (
              <section key={item.name} className={cn(CARD, "overflow-hidden")}>
                <h2 className={cn("flex items-center justify-between border-b bg-neutral-50/80 px-4 py-2.5 text-[14.5px] font-semibold dark:bg-white/[0.03]", LINE)}>
                  <span>
                    {year} 學測 {item.name}
                  </span>
                  <span className="text-[12px] font-normal tabular-nums text-neutral-400">{item.files.length} 個檔案</span>
                </h2>
                <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                  {item.files.map((file) => (
                    <li key={file.url}>
                      <a
                        href={file.url}
                        onClick={() => trackExamOpen("past", `${year} 學測 ${item.name} · ${file.label || "檔案"} (${file.ext})`)}
                        target="_blank"
                        rel="noreferrer"
                        className={cn("group flex items-center gap-3 px-4 py-3 text-[14px] active:bg-neutral-100/70 dark:active:bg-white/[0.04]", ROW_HOVER)}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 transition group-hover:bg-accent-500/10 group-hover:text-accent-600 dark:bg-white/[0.06] dark:group-hover:text-accent-300">
                          <Download className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{file.label || "檔案"}</span>
                        <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] uppercase text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-400">{file.ext}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="px-4 py-5 text-[12px] leading-5 text-neutral-400">
            檔案連到大考中心官網，由大考中心提供。這裡收的是學科能力測驗，
            <a href={CEEC_PAGE} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-neutral-600 dark:hover:text-neutral-300">
              原始頁面
            </a>
            。
          </p>
        </div>
      ) : tab === "成績" ? (
        <ScoreLog />
      ) : (
        <div>
          <div className="px-4 py-3">
            <a href={DRIVE_ROOT} onClick={() => trackExamOpen("mock", "完整雲端資料夾")} target="_blank" rel="noreferrer" className={btn("ghost", "md", "w-full justify-start gap-2.5 rounded-2xl !text-[13.5px]")}>
              <ExternalLink className="h-4 w-4" />
              打開完整雲端資料夾
            </a>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                value={mockQ}
                onChange={(e) => setMockQ(e.target.value)}
                placeholder="搜尋，例如 自編、數學A、115、北模"
                className={cn(FIELD, "pl-10")}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["全部", "自編", "南一", "翰林", "文昌"].map((name) => (
                <Chip
                  key={name}
                  active={mockPub === name}
                  onClick={() => {
                    setMockPub(name);
                    if (name !== "自編" && name !== "全部") setPracticeSubject("全部");
                  }}
                >
                  {name}
                </Chip>
              ))}
            </div>
          </div>

          {practiceSubjects.length > 0 ? (
            <div className="space-y-3 px-4 pb-4">
              <div>
                <h2 className="text-[15px] font-semibold">116 學測自編練習</h2>
                <p className="mt-1 text-[12.5px] leading-5 text-neutral-500">
                  數學A、自然、英文各 10 回。這是 Axiom community 自編練習卷，不是大考中心官方試題，也不是出版社考卷。
                </p>
              </div>
              <ChipRow className="px-0 py-0">
                {PRACTICE_FILTERS.map((name) => (
                  <Chip key={name} active={practiceSubject === name} tone="accent" onClick={() => setPracticeSubject(name)}>
                    {name}
                  </Chip>
                ))}
              </ChipRow>
              {practiceSubjects.map((item) => (
                <section key={item.id} className={cn(CARD, "overflow-hidden")}>
                  <h3 className={cn("flex items-center justify-between border-b bg-neutral-50/80 px-4 py-2.5 text-[14.5px] font-semibold dark:bg-white/[0.03]", LINE)}>
                    <span>
                      {item.name}
                      <span className="ml-2 text-[12px] font-normal text-neutral-400">
                        {item.minutes} 分鐘 · {item.score} 分
                      </span>
                    </span>
                    <span className="text-[12px] font-normal tabular-nums text-neutral-400">{item.papers.length} 回</span>
                  </h3>
                  {item.sheetShown ? (
                    <a
                      href={item.sheet.url}
                      onClick={() => trackExamOpen("practice", `自編 ${item.name} · ${item.sheet.label}`)}
                      download={item.sheet.download}
                      className={cn("group flex items-center gap-3 border-b px-4 py-3 text-[14px]", LINE, ROW_HOVER)}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 transition group-hover:bg-accent-500/10 group-hover:text-accent-600 dark:bg-white/[0.06] dark:group-hover:text-accent-300">
                        <Download className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.sheet.label}</span>
                      <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] uppercase text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-400">pdf</span>
                    </a>
                  ) : null}
                  <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                    {item.papers.map((paper) => (
                      <li key={paper.no} className="flex items-center gap-2 px-4 py-2.5">
                        <span className="w-14 shrink-0 text-[14px] tabular-nums">第 {paper.no} 回</span>
                        <a
                          href={paper.exam.url}
                          onClick={() => trackExamOpen("practice", `自編 ${item.name} 第 ${paper.no} 回 · 試題`)}
                          download={paper.exam.download}
                          className={cn(btn("soft", "sm"), "min-w-0 flex-1")}
                        >
                          試題
                        </a>
                        <a
                          href={paper.answer.url}
                          onClick={() => trackExamOpen("practice", `自編 ${item.name} 第 ${paper.no} 回 · 解答`)}
                          download={paper.answer.download}
                          className={cn(btn("soft", "sm"), "min-w-0 flex-1")}
                        >
                          解答
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : null}

          {mockPub !== "自編" ? (
            <>
              {mockGroups.map(([group, items]) => (
                <section key={group}>
                  <h2 className={cn("flex items-center justify-between border-y bg-neutral-50 px-4 py-2 text-[12.5px] font-semibold text-neutral-500 dark:bg-white/[0.03]", LINE)}>
                    <span>{group} 學年</span>
                    <span className="font-normal tabular-nums text-neutral-400">{items.length} 份</span>
                  </h2>
                  <ul>
                    {items.map((item) => {
                      const open = openId === item.id;
                      const listed = filesByFolder[item.id] ?? [];
                      const files = [...listed.filter((file) => !file.group), ...listed.filter((file) => file.group)];
                      return (
                        <li key={item.id} className={cn("border-b last:border-b-0", LINE)}>
                          <button
                            type="button"
                            onClick={() => toggleFolder(item.id)}
                            className={cn("flex w-full items-center gap-3 px-4 py-3 text-left active:bg-neutral-100/70 dark:active:bg-white/[0.04]", ROW_HOVER)}
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 dark:bg-white/[0.06]">
                              <FolderOpen className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[15px]">{item.name}</span>
                            <ChevronDown className={cn("h-4 w-4 shrink-0 text-neutral-400 transition", open && "rotate-180")} />
                          </button>
                          {open ? (
                            <div className="bg-neutral-50/70 pb-2 dark:bg-white/[0.02]">
                              {!files?.length ? (
                                <a href={driveFolder(item.id)} target="_blank" rel="noreferrer" className="block px-4 py-3 text-[13px] text-accent-600 hover:underline">
                                  到雲端打開這個資料夾
                                </a>
                              ) : null}
                              {files?.length ? (
                                <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                                  {files.map((file, index) => {
                                    const isFolder = file.ext === "folder";
                                    const label = file.group ? `${file.group} / ${file.name}` : file.name;
                                    return (
                                      <Fragment key={file.id}>
                                        {file.group && file.group !== files[index - 1]?.group ? (
                                          <li className="px-4 pb-1.5 pt-3 text-[12.5px] font-semibold text-neutral-500">{file.group}</li>
                                        ) : null}
                                        <li>
                                          <a
                                            href={isFolder ? driveFolder(file.id) : driveDownload(file.id)}
                                            download={isFolder ? undefined : file.name}
                                            target={isFolder ? "_blank" : undefined}
                                            rel={isFolder ? "noreferrer" : undefined}
                                            onClick={() => trackExamOpen("mock", `${item.name} · ${label}`)}
                                            className={cn("group flex items-center gap-3 px-4 py-2.5 text-[14px]", ROW_HOVER)}
                                          >
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-500 transition group-hover:bg-accent-500/10 group-hover:text-accent-600 dark:bg-white/[0.06] dark:group-hover:text-accent-300">
                                              {isFolder ? <ExternalLink className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                                            </span>
                                            <span className="min-w-0 flex-1 break-words leading-5">{file.name}</span>
                                            <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] uppercase text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-400">
                                              {isFolder ? "開啟" : file.ext || "file"}
                                            </span>
                                          </a>
                                        </li>
                                      </Fragment>
                                    );
                                  })}
                                </ul>
                              ) : null}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </>
          ) : null}
          {practiceSubjects.length === 0 && mockGroups.length === 0 ? (
            <EmptyState icon={FileSearch} title="沒有符合的模擬考" hint="換個關鍵字，或把篩選切回「全部」。" />
          ) : null}
          <p className="px-4 py-5 text-[12px] leading-5 text-neutral-400">
            自編練習卷放在 Axiom community，可直接下載，不是大考中心官方試題。出版社模擬考仍連到原雲端資料夾，版權屬於各家出版社。請只用在自己練習。
          </p>
        </div>
      )}
    </div>
  );
}

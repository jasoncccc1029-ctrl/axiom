"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Composer } from "@/components/tongjie/Composer";
import { PostRow } from "@/components/tongjie/PostRow";
import { Chip, ChipRow, EmptyState, FIELD_BOX, PageHeader, PostSkeleton, SectionLabel, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { listThreadPosts, SUBJECTS, toggleLike, type CommunityPost } from "@/lib/community";

function validBoard(value: string | null) {
  return value && (SUBJECTS as readonly string[]).includes(value) ? value : "";
}

function ExamTalk() {
  const { user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const fromExams = params.get("from") === "exams";
  const presetYear = (params.get("year") || "").replace(/\D/g, "").slice(0, 3);
  const presetBoard = validBoard(params.get("board"));
  const [year, setYear] = useState("");
  const [board, setBoard] = useState("");
  const [question, setQuestion] = useState("");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [related, setRelated] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [compose, setCompose] = useState(params.get("compose") === "1");
  const request = useRef(0);
  const filtered = Boolean(board || year || question);
  const relatedBoard = board || presetBoard;

  const load = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    setFailed(false);
    try {
      const rows = await listThreadPosts({
        topic: "考題",
        ...(board ? { board } : {}),
        ...(year ? { exam_year: year } : {}),
        ...(question ? { question_no: question } : {}),
      });
      if (id === request.current) setPosts(rows.filter((post) => post.topic === "考題"));
    } catch {
      if (id === request.current) {
        setPosts([]);
        setFailed(true);
      }
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [board, year, question]);

  useEffect(() => {
    void load();
  }, [load]);

  const empty = !loading && !failed && posts.length === 0;

  useEffect(() => {
    if (!empty) return;
    let active = true;
    setRelated([]);
    void listThreadPosts({ kind: "question", ...(relatedBoard ? { board: relatedBoard } : {}) })
      .then((rows) => {
        if (active) setRelated(rows.filter((post) => post.topic !== "考題").slice(0, 5));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [empty, relatedBoard]);

  const returnParams = new URLSearchParams();
  if (fromExams) returnParams.set("from", "exams");
  if (year || presetYear) returnParams.set("year", year || presetYear);
  if (relatedBoard) returnParams.set("board", relatedBoard);
  const returnQuery = returnParams.toString();
  const returnTo = `/tongjie/exam-talk${returnQuery ? `?${returnQuery}` : ""}`;
  returnParams.set("compose", "1");
  const composeReturn = `/tongjie/exam-talk?${returnParams.toString()}`;

  function clearFilters() {
    setBoard("");
    setYear("");
    setQuestion("");
  }

  function closeComposer() {
    setCompose(false);
    if (params.get("compose")) router.replace(returnTo, { scroll: false });
  }

  async function like(post: CommunityPost) {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(returnTo)}`);
      return;
    }
    const next = await toggleLike(post.id);
    const apply = (prev: CommunityPost[]) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item));
    setPosts(apply);
    setRelated(apply);
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.examTalk")} subtitle={t("page.examTalkSubtitle")} back={fromExams ? "/tongjie/exams" : undefined} right={<button type="button" onClick={() => setCompose(true)} className={btn("accent", "sm")}>{t("common.post")}</button>}>
        <ChipRow>
          <Chip active={!board} onClick={() => setBoard("")}>全部科目</Chip>
          {SUBJECTS.map((item) => (
            <Chip key={item} active={board === item} onClick={() => setBoard(item)}>{item}</Chip>
          ))}
        </ChipRow>
        <div className="grid grid-cols-2 gap-2 px-4 pb-3">
          <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="年度，例如 115" className={FIELD_BOX} />
          <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="題號" className={FIELD_BOX} />
        </div>
      </PageHeader>
      {loading ? <PostSkeleton /> : null}
      {failed ? (
        <EmptyState
          icon={MessageSquareText}
          title="考題討論暫時載入失敗"
          hint="請檢查網路後再試一次。"
          action={<button type="button" onClick={() => void load()} className={btn("soft", "md")}>重新載入</button>}
        />
      ) : null}
      {empty ? (
        <>
          <EmptyState
            icon={MessageSquareText}
            title={filtered ? "還沒有符合條件的考題討論" : "還沒有人發問考題"}
            hint="寫下你卡在哪一題、原本怎麼想，讓同學一起討論。"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setCompose(true)} className={btn("accent", "md")}>我要發問</button>
                {filtered ? (
                  <button type="button" onClick={clearFilters} className={btn("soft", "md")}>清除篩選</button>
                ) : (
                  <Link href="/tongjie/exams" className={btn("soft", "md")}>回學測試題</Link>
                )}
              </div>
            }
          />
          {related.length > 0 ? (
            <section>
              <SectionLabel right={<Link href="/tongjie/discuss" className="text-[12.5px] text-neutral-500 hover:text-accent-600">看更多討論</Link>}>
                {relatedBoard ? `先看看${relatedBoard}的其他提問` : "先看看社群裡的其他提問"}
              </SectionLabel>
              {related.map((post) => (
                <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
              ))}
            </section>
          ) : null}
        </>
      ) : null}
      {!loading
        ? posts.map((post) => <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />)
        : null}
      <Composer
        open={compose}
        onClose={closeComposer}
        onPosted={() => void load()}
        defaults={{ topic: "考題", exam_year: year || presetYear, question_no: question, board: relatedBoard, returnTo: composeReturn }}
      />
    </div>
  );
}

export default function ExamTalkPage() {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <ExamTalk />
    </Suspense>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { Composer } from "@/components/tongjie/Composer";
import { PostRow } from "@/components/tongjie/PostRow";
import { Chip, ChipRow, EmptyState, FIELD_BOX, PageHeader, PostSkeleton, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { listThreadPosts, SUBJECTS, toggleLike, type CommunityPost } from "@/lib/community";

export default function ExamTalkPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [year, setYear] = useState("");
  const [board, setBoard] = useState("");
  const [question, setQuestion] = useState("");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [compose, setCompose] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPosts(
        await listThreadPosts({
          topic: "考題",
          ...(board ? { board } : {}),
          ...(year ? { exam_year: year } : {}),
          ...(question ? { question_no: question } : {}),
        })
      );
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [board, year, question]);

  useEffect(() => {
    void load();
  }, [load]);

  async function like(post: CommunityPost) {
    if (!user) {
      router.push("/login?next=/tongjie/exam-talk");
      return;
    }
    const next = await toggleLike(post.id);
    setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, ...next } : item)));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.examTalk")} subtitle={t("page.examTalkSubtitle")} right={<button type="button" onClick={() => setCompose(true)} className={btn("accent", "sm")}>{t("common.post")}</button>}>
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
      {!loading && posts.length === 0 ? (
        <EmptyState icon={MessageSquareText} title="還沒有符合條件的考題討論" hint="可以先寫你卡在哪一題、你怎麼判斷。" />
      ) : null}
      {posts.map((post) => (
        <PostRow key={post.id} post={post} onLike={(item) => void like(item)} />
      ))}
      <Composer open={compose} onClose={() => setCompose(false)} onPosted={() => void load()} defaults={{ topic: "考題", exam_year: year }} />
    </div>
  );
}

import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { examSnapshot, READ_ONLY, staticPosts } from "@/lib/community-static";

export const dynamic = "force-dynamic";

function emptyGet(path: string) {
  if (path === "countdown") {
    const exam = examSnapshot();
    const days = exam.days_left;
    const label =
      exam.phase === "after"
        ? "考後整理"
        : exam.phase === "during"
          ? "考試進行中"
          : days <= 3
            ? "考前三天"
            : days <= 7
              ? "考前一週"
              : days <= 14
                ? "考前兩週"
                : days <= 30
                  ? "考前一個月"
                  : "長期準備";
    return { stage: exam.phase === "before" ? "early" : exam.phase, label, days_left: days, phase: exam.phase, exam };
  }
  if (path === "challenges/today") return { day: examSnapshot().today, items: [], stats: null };
  if (path === "quiz/lobby") {
    return { stages: ["國文", "英文", "數學A", "數學B", "社會", "自然", "混合"], note: "Axiom 自編學測練習對戰。", stats: { played: 0, won: 0, best: 0 }, mine: [], recent: [] };
  }
  if (path === "feedback") return [];
  if (path === "leaderboard") {
    return { week_start: examSnapshot().today, note: "分數來自本週答對挑戰、發文、回覆與完成計畫，不看模擬考或學測成績。", rows: [] };
  }
  if (path === "trending") {
    const posts = staticPosts({});
    return { posts: posts.slice(0, 8), hashtags: [], empty: posts.length === 0 };
  }
  if (path === "intel") {
    const posts = staticPosts({}).slice(0, 8);
    return {
      post_count: posts.length,
      boards: [],
      sources: posts.map((post) => ({
        id: post.id,
        title: post.title,
        board: post.board,
        topic: "",
        href: `/tongjie/p/${post.id}`,
        excerpt: post.body.slice(0, 80),
      })),
      summary: posts.length ? "線上免費版只列出目前看得到的示範討論，沒有另外產生結論。" : "",
      method: "extractive",
      note: "只根據真實同學的貼文整理。示範討論不列入，沒有真實貼文時不會產生結論。",
    };
  }
  if (path.startsWith("books/") && path.endsWith("/reviews")) return [];
  if (path.startsWith("arena/") && path !== "arena") return NextResponse.json({ detail: "找不到這題" }, { status: 404 });
  return [];
}

async function handle(request: NextRequest, path: string[]) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  const joined = path.join("/");
  if (request.method === "GET") {
    const payload = emptyGet(joined);
    if (payload instanceof NextResponse) return payload;
    return NextResponse.json(payload);
  }
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return handle(request, path);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return handle(request, path);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return handle(request, path);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return handle(request, path);
}

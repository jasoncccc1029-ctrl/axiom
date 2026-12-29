import data from "@/data/community-static.json";
import type { Book, CommunityHome, CommunityPost, CommunityPostDetail } from "@/lib/community";
import { SUBJECTS, STAGES, BOARDS } from "@/lib/community";

const books = data.books as Book[];
const posts = data.posts as CommunityPost[];
const details = data.details as Record<string, CommunityPostDetail>;

const EXAM = {
  label: "116學年度學科能力測驗",
  source: "大學入學考試中心 116 學年度簡章",
  source_url: "https://www.ceec.edu.tw/",
  start: "2027-01-22",
  end: "2027-01-24",
  sessions: [
    {
      date: "2027-01-22",
      weekday: "五",
      items: [
        { name: "數學A", start: "09:20", end: "11:00", minutes: 100 },
        { name: "自然", start: "12:50", end: "14:40", minutes: 110 },
      ],
    },
    {
      date: "2027-01-23",
      weekday: "六",
      items: [
        { name: "英文", start: "09:20", end: "11:00", minutes: 100 },
        { name: "國綜", start: "12:50", end: "14:20", minutes: 90 },
        { name: "國寫", start: "15:20", end: "16:50", minutes: 90 },
      ],
    },
    {
      date: "2027-01-24",
      weekday: "日",
      items: [
        { name: "數學B", start: "09:20", end: "11:00", minutes: 100 },
        { name: "社會", start: "12:50", end: "14:40", minutes: 110 },
      ],
    },
  ],
  milestones: [
    { date: "2027-01-05", label: "公布試場分配與應試號碼" },
    { date: "2027-01-22", label: "學測第一天" },
    { date: "2027-01-24", label: "學測最後一天" },
    { date: "2027-02-25", label: "公布成績" },
  ],
  rules: [
    "預備鈴在開考前 5 分鐘響起，持應試有效證件正本即可入場。",
    "開考 20 分鐘後不得入場。",
    "開考後 60 分鐘內不得離場；生病或特殊原因並經監試人員同意者除外。",
    "上午 09:40 截止入場、10:20 起可離場。",
    "下午第一節 13:10 截止入場、13:50 起可離場。",
    "國寫 15:40 截止入場、16:20 起可離場。",
  ],
  kit: ["准考證", "身分證或其他應試有效證件正本", "2B 鉛筆", "橡皮擦", "透明水壺", "手機、計算機、智慧手錶留在場外"],
};

function taipeiToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}

function diffDays(iso: string, today: string): number {
  const a = Date.parse(`${iso}T00:00:00+08:00`);
  const b = Date.parse(`${today}T00:00:00+08:00`);
  return Math.round((a - b) / 86400000);
}

export function examSnapshot() {
  const today = taipeiToday();
  const startDays = diffDays(EXAM.start, today);
  const endDays = diffDays(EXAM.end, today);
  const phase: "before" | "during" | "after" = startDays > 0 ? "before" : endDays < 0 ? "after" : "during";
  return {
    ...EXAM,
    today,
    phase,
    days_left: phase === "before" ? startDays : phase === "during" ? 0 : startDays,
    sessions: EXAM.sessions.map((day) => ({ ...day, days_left: diffDays(day.date, today) })),
    milestones: EXAM.milestones.map((item) => ({ ...item, days_left: diffDays(item.date, today) })),
  };
}

export function staticBooks(subject?: string | null): Book[] {
  if (!subject) return books;
  return books.filter((book) => book.subject === subject);
}

export function staticBook(id: number): Book | undefined {
  return books.find((book) => book.id === id);
}

export function staticPosts(params: { kind?: string | null; board?: string | null; q?: string | null; author?: string | null; book_id?: string | null }): CommunityPost[] {
  const needle = (params.q || "").trim().toLowerCase();
  const bookId = params.book_id ? Number(params.book_id) : NaN;
  return posts.filter((post) => {
    if (params.kind && post.kind !== params.kind) return false;
    if (params.board && post.board !== params.board) return false;
    if (params.author && post.author_handle !== params.author) return false;
    if (Number.isFinite(bookId) && post.book_id !== bookId) return false;
    if (needle && !`${post.title} ${post.body}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

export function staticPostDetail(id: number): CommunityPostDetail | undefined {
  return details[String(id)];
}

export function staticHome(): CommunityHome {
  const gsat = books.filter((book) => book.stage !== "在校");
  return {
    exam: examSnapshot(),
    subjects: [...SUBJECTS],
    boards: [...BOARDS],
    stages: [...STAGES],
    top_books: gsat.slice(0, 5),
    latest_posts: staticPosts({ kind: "board" }).slice(0, 4),
    latest_advice: staticPosts({ kind: "advice" }).slice(0, 3),
    plan_open_count: 0,
    plan_preview: [],
  };
}

export const READ_ONLY = "線上免費版只能逛書榜和示範討論。發文、評分要等後端再開。";

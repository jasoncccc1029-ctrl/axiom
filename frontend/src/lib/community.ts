import { apiDelete, apiGet, apiPatchJson, apiPostJson } from "@/lib/api";

const COMMUNITY_FRESH_MS = 20_000;

function communityGet<T>(path: string): Promise<T> {
  return apiGet<T>(path, { freshMs: COMMUNITY_FRESH_MS });
}

export function readSessionJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeSessionJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private-mode failures.
  }
}

/** Drop the feed snapshot so a change shows up on the next visit. */
export function forgetFeedSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem("axiom_feed_v1");
  } catch {
    // Ignore private-mode failures.
  }
}

export const SUBJECTS = ["國文", "英文", "數學A", "數學B", "社會", "自然"] as const;
export const BOARDS = [...SUBJECTS, "升學", "考場", "心情"] as const;
export const STAGES = ["基礎", "總複習", "題本", "工具書", "在校"] as const;

export type ExamSessionItem = {
  name: string;
  start: string;
  end: string;
  minutes: number;
};

export type ExamSession = {
  date: string;
  weekday: string;
  days_left: number;
  items: ExamSessionItem[];
};

export type ExamMilestone = {
  date: string;
  label: string;
  days_left: number;
};

export type ExamSnapshot = {
  label: string;
  source: string;
  source_url: string;
  start: string;
  end: string;
  today: string;
  phase: "before" | "during" | "after";
  days_left: number;
  sessions: ExamSession[];
  milestones: ExamMilestone[];
  rules: string[];
  kit: string[];
};

export type Book = {
  id: number;
  subject: string;
  title: string;
  publisher: string;
  stage: string;
  blurb: string;
  palette?: string;
  audience?: string;
  cover?: string | null;
  sold?: number | null;
  shop_url?: string | null;
  average: number | null;
  votes: number;
  my_score: number | null;
  created_at: string | null;
  rec_stars?: number | null;
  rec_avoid?: boolean;
  rec_label?: string;
  rec_blurb?: string;
  rec_source?: string;
  rec_source_url?: string;
  rec_year?: number | null;
  rec_order?: number;
};

const SUBJECT_RANK = Object.fromEntries(SUBJECTS.map((name, index) => [name, index])) as Record<string, number>;

export function recStars(book: Book): number {
  if (book.rec_avoid) return -1;
  return book.rec_stars ?? 0;
}

export function byExpertRank(a: Book, b: Book): number {
  const star = recStars(b) - recStars(a);
  if (star) return star;
  const sub = (SUBJECT_RANK[a.subject] ?? 99) - (SUBJECT_RANK[b.subject] ?? 99);
  if (sub) return sub;
  const order = (a.rec_order || 9999) - (b.rec_order || 9999);
  if (order) return order;
  const votes = b.votes - a.votes;
  if (votes) return votes;
  return (b.sold ?? 0) - (a.sold ?? 0);
}

export function bySoldRank(a: Book, b: Book): number {
  const sold = (b.sold ?? 0) - (a.sold ?? 0);
  if (sold) return sold;
  return byExpertRank(a, b);
}

export function topExpertBooks(books: Book[], n: number): Book[] {
  return books.filter((book) => book.stage !== "在校").sort(byExpertRank).slice(0, n);
}

export function topSoldBooks(books: Book[], n: number): Book[] {
  return books.filter((book) => book.stage !== "在校").sort(bySoldRank).slice(0, n);
}

export function shopeeBuyUrl(book: Pick<Book, "title" | "publisher" | "shop_url">): string {
  if (book.shop_url) return book.shop_url;
  const keyword = [book.title, book.publisher].filter(Boolean).join(" ");
  return `https://shopee.tw/search?keyword=${encodeURIComponent(keyword)}`;
}

export const POST_KIND_LABEL: Record<string, string> = {
  checkin: "打卡",
  question: "提問",
  board: "討論",
  advice: "學長姐",
};

export const POST_TOPICS = ["心得", "成績", "進度", "討論", "求助", "倒數", "考題", "展示", "資源", "匿名"] as const;
// Keep in sync with EXAM_TYPES in backend/app/community/catalog.py.
export const EXAM_TYPES = ["選擇", "選填", "混合", "非選", "寫作", "其他"] as const;
export const CHALLENGE_SUBJECTS = ["國文", "英文", "數學A", "數學B", "物理", "化學", "生物", "地球科學"] as const;

export type CommunityPost = {
  id: number;
  kind: "board" | "advice" | "checkin" | "question";
  board: string;
  title: string;
  body: string;
  cohort: string;
  highlight: string;
  editorial: boolean;
  demo?: boolean;
  author_name: string;
  author_id: number;
  author_handle?: string;
  author_grade?: string;
  author_city?: string;
  author_hue?: number;
  book_id?: number | null;
  book?: Book | null;
  like_count: number;
  comment_count: number;
  liked: boolean;
  created_at: string | null;
  edited_at?: string | null;
  anonymous?: boolean;
  hashtags?: string[];
  topic?: string;
  exam_year?: string;
  question_no?: string;
  exam_type?: string;
  score?: Record<string, number>;
  hidden?: boolean;
  group_id?: number | null;
  bookmarked?: boolean;
  mine?: boolean;
};

export type CommunityComment = {
  id: number;
  body: string;
  author_name: string;
  author_id: number;
  author_handle?: string;
  author_grade?: string;
  author_hue?: number;
  created_at: string | null;
  parent_id?: number | null;
  anonymous?: boolean;
  mine?: boolean;
  demo?: boolean;
};

export type CommunityPostDetail = CommunityPost & {
  comments: CommunityComment[];
};

export type StudyTask = {
  id: number;
  subject: string;
  title: string;
  due_on: string | null;
  done: boolean;
  created_at: string | null;
};

export type CommunityProfile = {
  handle: string;
  name: string;
  grade: string;
  city: string;
  bio: string;
  hue: number;
  post_count: number;
  demo?: boolean;
};

export type CommunityHome = {
  exam: ExamSnapshot;
  subjects: string[];
  boards: string[];
  stages: string[];
  top_books: Book[];
  latest_posts: CommunityPost[];
  latest_advice: CommunityPost[];
  plan_open_count: number;
  plan_preview: StudyTask[];
};

export function formatWhen(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-TW", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Taipei",
    hourCycle: "h23",
  }).format(date);
}

export function formatDay(iso: string | null): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${Number(month)}/${Number(day)}`;
}

export function daysLabel(days: number): string {
  if (days > 0) return `${days} 天後`;
  if (days === 0) return "今天";
  return `${Math.abs(days)} 天前`;
}

export function getProfile(handle: string): Promise<CommunityProfile> {
  return apiGet<CommunityProfile>(`/api/community/profiles/${encodeURIComponent(handle)}`);
}

export function getCommunityHome(): Promise<CommunityHome> {
  return communityGet<CommunityHome>("/api/community/home");
}

export function listBooks(subject?: string): Promise<Book[]> {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return communityGet<Book[]>(`/api/community/books${query}`);
}

export function getBook(id: number): Promise<Book> {
  return communityGet<Book>(`/api/community/books/${id}`);
}

export function createBook(input: {
  subject: string;
  title: string;
  publisher: string;
  stage: string;
  blurb: string;
}): Promise<Book> {
  return apiPostJson<Book>("/api/community/books", input);
}

export function voteBook(id: number, score: number): Promise<Book> {
  return apiPostJson<Book>(`/api/community/books/${id}/vote`, { score });
}

export function listPosts(kind: "board" | "advice", board?: string): Promise<CommunityPost[]> {
  const params = new URLSearchParams({ kind });
  if (board) params.set("board", board);
  return communityGet<CommunityPost[]>(`/api/community/posts?${params.toString()}`);
}

export function listThreadPosts(params: {
  kind?: string;
  board?: string;
  q?: string;
  author?: string;
  book_id?: number;
  topic?: string;
  hashtag?: string;
  exam_year?: string;
  question_no?: string;
  exam_type?: string;
  anonymous?: boolean;
  group_id?: number;
  sort?: string;
}): Promise<CommunityPost[]> {
  const search = new URLSearchParams();
  if (params.kind) search.set("kind", params.kind);
  if (params.board) search.set("board", params.board);
  if (params.q) search.set("q", params.q);
  if (params.author) search.set("author", params.author);
  if (params.book_id) search.set("book_id", String(params.book_id));
  if (params.topic) search.set("topic", params.topic);
  if (params.hashtag) search.set("hashtag", params.hashtag);
  if (params.exam_year) search.set("exam_year", params.exam_year);
  if (params.question_no) search.set("question_no", params.question_no);
  if (params.exam_type) search.set("exam_type", params.exam_type);
  if (params.anonymous) search.set("anonymous", "true");
  if (params.group_id) search.set("group_id", String(params.group_id));
  if (params.sort) search.set("sort", params.sort);
  const query = search.toString();
  return communityGet<CommunityPost[]>(`/api/community/posts${query ? `?${query}` : ""}`);
}

export function createPost(input: {
  kind: "board" | "advice" | "checkin" | "question";
  board: string;
  title: string;
  body: string;
  cohort?: string;
  highlight?: string;
  book_id?: number | null;
  anonymous?: boolean;
  hashtags?: string;
  topic?: string;
  exam_year?: string;
  question_no?: string;
  exam_type?: string;
  score?: Record<string, number>;
  group_id?: number | null;
}): Promise<CommunityPost> {
  return apiPostJson<CommunityPost>("/api/community/posts", input);
}

export function ago(iso: string | null): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.max(0, (Date.now() - then) / 1000);
  if (seconds < 60) return "剛剛";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分鐘`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小時`;
  if (seconds < 86400 * 7) return `${Math.floor(seconds / 86400)} 天`;
  return formatDay(iso.slice(0, 10));
}

export function getPost(id: number): Promise<CommunityPostDetail> {
  return apiGet<CommunityPostDetail>(`/api/community/posts/${id}`);
}

export function listMyPosts(): Promise<CommunityPost[]> {
  return apiGet<CommunityPost[]>("/api/community/me/posts");
}

export async function listPostsByIds(ids: number[]): Promise<CommunityPost[]> {
  if (ids.length === 0) return [];
  const rows = await apiGet<CommunityPost[]>(`/api/community/posts?ids=${ids.slice(0, 80).join(",")}`);
  const byId = new Map(rows.map((post) => [post.id, post]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export type PostPatch = Partial<
  Pick<CommunityPost, "kind" | "board" | "body" | "highlight" | "book_id" | "exam_year" | "question_no" | "exam_type" | "score">
> & { hashtags?: string };

export async function updatePost(id: number, patch: PostPatch): Promise<CommunityPost> {
  const next = await apiPatchJson<CommunityPost>(`/api/community/posts/${id}`, patch);
  forgetFeedSnapshot();
  return next;
}

export async function deletePost(id: number): Promise<void> {
  await apiDelete(`/api/community/posts/${id}`);
  forgetFeedSnapshot();
}

export function commentOnPost(
  id: number,
  body: string,
  extra?: { parent_id?: number | null; anonymous?: boolean }
): Promise<CommunityComment> {
  return apiPostJson<CommunityComment>(`/api/community/posts/${id}/comments`, { body, ...extra });
}

export function deleteComment(id: number): Promise<void> {
  return apiDelete(`/api/community/comments/${id}`);
}

export function toggleLike(id: number): Promise<{ liked: boolean; like_count: number }> {
  return apiPostJson(`/api/community/posts/${id}/like`, {});
}

export function listPlan(): Promise<StudyTask[]> {
  return apiGet<StudyTask[]>("/api/community/plan");
}

export function createTask(input: {
  subject: string;
  title: string;
  due_on: string | null;
}): Promise<StudyTask> {
  return apiPostJson<StudyTask>("/api/community/plan", input);
}

export function applyPlanTemplate(): Promise<StudyTask[]> {
  return apiPostJson<StudyTask[]>("/api/community/plan/template", {});
}

export function updateTask(
  id: number,
  patch: Partial<Pick<StudyTask, "title" | "subject" | "due_on" | "done">>
): Promise<StudyTask> {
  return apiPatchJson<StudyTask>(`/api/community/plan/${id}`, patch);
}

export function deleteTask(id: number): Promise<void> {
  return apiDelete(`/api/community/plan/${id}`);
}

export function engagementScore(post: CommunityPost): number {
  return post.like_count + post.comment_count;
}

export function trendingPosts(posts: CommunityPost[], n: number): CommunityPost[] {
  return [...posts]
    .sort((a, b) => {
      const score = engagementScore(b) - engagementScore(a);
      if (score) return score;
      return (b.created_at || "").localeCompare(a.created_at || "");
    })
    .slice(0, n);
}

export function subjectActivity(posts: CommunityPost[]): { subject: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    if (!post.board) continue;
    counts.set(post.board, (counts.get(post.board) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([subject, count]) => ({ subject, count }))
    .sort((a, b) => b.count - a.count || a.subject.localeCompare(b.subject, "zh-Hant"));
}

export function communityStats(posts: CommunityPost[]): {
  posts: number;
  likes: number;
  comments: number;
  authors: number;
} {
  return {
    posts: posts.length,
    likes: posts.reduce((sum, post) => sum + post.like_count, 0),
    comments: posts.reduce((sum, post) => sum + post.comment_count, 0),
    authors: new Set(posts.map((post) => post.author_id)).size,
  };
}

export function recommendedPosts(posts: CommunityPost[], n: number): CommunityPost[] {
  const questions = posts.filter((post) => post.kind === "question");
  const pool = questions.length > 0 ? questions : posts;
  return [...pool]
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
    .slice(0, n);
}

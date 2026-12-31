import { apiGet, apiPatchJson, apiPostJson } from "@/lib/api";
import type { CommunityPost, ExamSnapshot } from "@/lib/community";

export type CohortProfile = {
  handle: string;
  name: string;
  grade: string;
  city: string;
  bio: string;
  hue: number;
  match_opt_in: boolean;
  match_subjects: string[];
  match_slots: string[];
  share_progress: boolean;
};

export type MatchPerson = {
  handle: string;
  name: string;
  grade: string;
  city: string;
  hue: number;
  subjects: string[];
  slots: string[];
  bio: string;
};

export type BookReview = {
  id: number;
  book_id: number;
  rating: number;
  stage: string;
  body: string;
  used: boolean;
  author_name: string;
  author_handle: string;
  created_at: string | null;
};

export type Poll = {
  id: number;
  question: string;
  board: string;
  closed: boolean;
  total: number;
  my_vote: number | null;
  created_at: string | null;
  options: { id: number; label: string; votes: number }[];
};

export type StudyGroup = {
  id: number;
  name: string;
  subject: string;
  blurb: string;
  member_count: number;
  joined: boolean;
  owner_id: number;
  created_at: string | null;
};

export type ChallengeItem = {
  id: number;
  subject: string;
  prompt: string;
  source: string;
  answered: boolean;
  is_correct: boolean | null;
  explanation: string;
  your_answer: string;
};

export type ChallengeToday = {
  day: string;
  items: ChallengeItem[];
  stats: { attempted: number; correct: number; accuracy: number | null; streak: number } | null;
};

export type Leaderboard = {
  week_start: string;
  note: string;
  rows: {
    user_id: number;
    name: string;
    handle: string;
    hue: number;
    score: number;
    parts: { challenge: number; posts: number; comments: number; plan: number };
  }[];
};

export type ArenaProblem = {
  id: number;
  subject: string;
  title: string;
  body: string;
  verified_count?: number;
  author_id?: number;
  mine?: boolean;
  created_at: string | null;
  solutions?: { id: number; body: string; verified: boolean; mine: boolean; created_at: string | null }[];
};

export type ResourceItem = {
  id: number;
  title: string;
  kind: string;
  subject: string;
  body: string;
  link: string;
  author_name: string;
  author_handle: string;
  created_at: string | null;
};

export type CountdownStage = {
  stage: string;
  label: string;
  days_left: number;
  phase: string;
  exam: ExamSnapshot;
};

export type IntelPayload = {
  post_count: number;
  boards: { board: string; count: number }[];
  sources: { id: number; title: string; board: string; topic: string; href: string; excerpt: string }[];
  summary: string;
  method: string;
  note: string;
};

export function getCohortMe(): Promise<CohortProfile> {
  return apiGet<CohortProfile>("/api/community/me");
}

export function updateCohortMe(patch: Partial<CohortProfile>): Promise<CohortProfile> {
  return apiPatchJson<CohortProfile>("/api/community/me", patch);
}

export function listMatches(): Promise<MatchPerson[]> {
  return apiGet<MatchPerson[]>("/api/community/matches");
}

export function toggleBookmarkApi(postId: number): Promise<{ bookmarked: boolean }> {
  return apiPostJson(`/api/community/posts/${postId}/bookmark`, {});
}

export function listBookmarkPosts(): Promise<CommunityPost[]> {
  return apiGet<CommunityPost[]>("/api/community/bookmarks");
}

export function reportContent(input: { target_type: "post" | "comment" | "resource"; target_id: number; reason: string }) {
  return apiPostJson<{ reported: boolean; hidden: boolean; count: number }>("/api/community/reports", input);
}

export function getCountdown(): Promise<CountdownStage> {
  return apiGet<CountdownStage>("/api/community/countdown", { freshMs: 20_000 });
}

export function listBookReviews(bookId: number): Promise<BookReview[]> {
  return apiGet<BookReview[]>(`/api/community/books/${bookId}/reviews`);
}

export function writeBookReview(
  bookId: number,
  input: { used: boolean; stage: string; rating: number; body: string }
): Promise<{ saved: boolean; reviews: BookReview[] }> {
  return apiPostJson(`/api/community/books/${bookId}/reviews`, input);
}

export function listPolls(): Promise<Poll[]> {
  return apiGet<Poll[]>("/api/community/polls");
}

export function createPoll(input: { question: string; board: string; options: string[] }): Promise<Poll> {
  return apiPostJson<Poll>("/api/community/polls", input);
}

export function votePoll(pollId: number, optionId: number): Promise<Poll> {
  return apiPostJson<Poll>(`/api/community/polls/${pollId}/vote`, { option_id: optionId });
}

export function listGroups(): Promise<StudyGroup[]> {
  return apiGet<StudyGroup[]>("/api/community/groups");
}

export function createGroup(input: { name: string; subject: string; blurb: string }): Promise<StudyGroup> {
  return apiPostJson<StudyGroup>("/api/community/groups", input);
}

export function joinGroup(id: number): Promise<StudyGroup> {
  return apiPostJson<StudyGroup>(`/api/community/groups/${id}/join`, {});
}

export function leaveGroup(id: number): Promise<StudyGroup> {
  return apiPostJson<StudyGroup>(`/api/community/groups/${id}/leave`, {});
}

export function getChallengeToday(): Promise<ChallengeToday> {
  return apiGet<ChallengeToday>("/api/community/challenges/today");
}

export function answerChallenge(itemId: number, answer: string): Promise<{
  id: number;
  is_correct: boolean;
  explanation: string;
  answer: string;
  stats: ChallengeToday["stats"];
}> {
  return apiPostJson("/api/community/challenges/answer", { item_id: itemId, answer });
}

export function getLeaderboard(): Promise<Leaderboard> {
  return apiGet<Leaderboard>("/api/community/leaderboard");
}

export function listArena(subject?: string): Promise<ArenaProblem[]> {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return apiGet<ArenaProblem[]>(`/api/community/arena${query}`);
}

export function createArena(input: { subject: string; title: string; body: string; expected_answer: string }): Promise<ArenaProblem> {
  return apiPostJson<ArenaProblem>("/api/community/arena", input);
}

export function getArena(id: number): Promise<ArenaProblem> {
  return apiGet<ArenaProblem>(`/api/community/arena/${id}`);
}

export function solveArena(id: number, body: string): Promise<ArenaProblem> {
  return apiPostJson<ArenaProblem>(`/api/community/arena/${id}/solutions`, { body });
}

export function verifyArenaSolution(id: number): Promise<ArenaProblem> {
  return apiPostJson<ArenaProblem>(`/api/community/arena-solutions/${id}/verify`, {});
}

export function listResources(subject?: string): Promise<ResourceItem[]> {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return apiGet<ResourceItem[]>(`/api/community/resources${query}`);
}

export function createResource(input: {
  title: string;
  kind: string;
  subject: string;
  body: string;
  link: string;
  copyright_ok: boolean;
}): Promise<ResourceItem> {
  return apiPostJson<ResourceItem>("/api/community/resources", input);
}

export function getTrending(): Promise<{ posts: CommunityPost[]; hashtags: { tag: string; count: number }[]; empty: boolean }> {
  return apiGet("/api/community/trending");
}

export function getIntel(): Promise<IntelPayload> {
  return apiGet<IntelPayload>("/api/community/intel");
}

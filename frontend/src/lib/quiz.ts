import { apiGet, apiPostJson } from "@/lib/api";

export type QuizMatchRow = {
  id: number;
  stage: string;
  player_score: number;
  opponent_score: number;
  opponent_name: string;
  won: boolean;
  player_name: string;
  created_at: string | null;
};

export type QuizLobby = {
  stages: string[];
  note: string;
  stats: { played: number; won: number; best: number };
  mine: QuizMatchRow[];
  recent: QuizMatchRow[];
};

export type FeedbackRow = {
  id: number;
  kind: string;
  body: string;
  page: string;
  created_at: string | null;
};

export function getQuizLobby(): Promise<QuizLobby> {
  return apiGet<QuizLobby>("/api/community/quiz/lobby");
}

export function saveQuizMatch(input: {
  stage: string;
  player_score: number;
  opponent_score: number;
  opponent_name: string;
  answers: { id: string; choice: number | null; correct: boolean; ms: number }[];
}): Promise<QuizMatchRow> {
  return apiPostJson<QuizMatchRow>("/api/community/quiz/matches", input);
}

export function listMyFeedback(): Promise<FeedbackRow[]> {
  return apiGet<FeedbackRow[]>("/api/community/feedback");
}

export function submitFeedback(input: {
  kind: string;
  body: string;
  page?: string;
  contact?: string;
}): Promise<FeedbackRow> {
  return apiPostJson<FeedbackRow>("/api/community/feedback", input);
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Swords } from "lucide-react";
import { PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { getQuizLobby, saveQuizMatch, type QuizLobby } from "@/lib/quiz";
import { QUIZ_STAGES, questionsFor, scoreAnswer, type QuizQuestion, type QuizStage } from "@/lib/quiz-bank";
import { cn } from "@/lib/utils";

type Phase = "lobby" | "matching" | "vs" | "play" | "reveal" | "result";

type RoundLog = {
  id: string;
  choice: number | null;
  correct: boolean;
  ms: number;
  gained: number;
};

type GhostRound = { correct: boolean; ms: number };

const TIME_MS = 10000;
const GHOST_KEY = "axiom_quiz_ghost";

function shuffle<T>(rows: T[]) {
  const next = [...rows];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function readGhost(stage: QuizStage): GhostRound[] | null {
  try {
    const raw = localStorage.getItem(`${GHOST_KEY}:${stage}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GhostRound[];
    return Array.isArray(parsed) && parsed.length >= 6 ? parsed.slice(0, 6) : null;
  } catch {
    return null;
  }
}

function writeGhost(stage: QuizStage, rounds: RoundLog[]) {
  try {
    localStorage.setItem(
      `${GHOST_KEY}:${stage}`,
      JSON.stringify(rounds.map((row) => ({ correct: row.correct, ms: row.ms })))
    );
  } catch {
    // ignore
  }
}

function buildOpponent(stage: QuizStage, questions: QuizQuestion[]) {
  const ghost = readGhost(stage);
  if (ghost) {
    return {
      name: "差時對手",
      hint: "用你上次這關的作答紀錄對打",
      rounds: ghost,
    };
  }
  const skill = stage === "混合" ? 0.58 : 0.68;
  return {
    name: `${stage}關主`,
    hint: "目前沒有差時紀錄，先由關主應戰",
    rounds: questions.map(() => ({
      correct: Math.random() < skill,
      ms: 2400 + Math.round(Math.random() * 5200),
    })),
  };
}

export function QuizBattle() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>("lobby");
  const [stage, setStage] = useState<QuizStage>("國文");
  const [lobby, setLobby] = useState<QuizLobby | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [remain, setRemain] = useState(TIME_MS);
  const [playerScore, setPlayerScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [logs, setLogs] = useState<RoundLog[]>([]);
  const [oppName, setOppName] = useState("關主");
  const [oppHint, setOppHint] = useState("");
  const [oppRounds, setOppRounds] = useState<GhostRound[]>([]);
  const [saved, setSaved] = useState<string | null>(null);
  const startedAt = useRef(0);
  const locked = useRef(false);
  const comboRef = useRef(0);
  const scoreRef = useRef(0);
  const oppScoreRef = useRef(0);
  const logsRef = useRef<RoundLog[]>([]);
  const indexRef = useRef(0);
  const questionsRef = useRef<QuizQuestion[]>([]);
  const oppRoundsRef = useRef<GhostRound[]>([]);
  const stageRef = useRef<QuizStage>("國文");
  const oppNameRef = useRef("關主");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    void getQuizLobby()
      .then(setLobby)
      .catch(() => setLobby(null));
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, []);

  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  }

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  const question = questions[index];
  const last = index === questions.length - 1;
  const progress = questions.length ? ((index + (phase === "reveal" || phase === "result" ? 1 : 0)) / questions.length) * 100 : 0;

  function startMatch(nextStage: QuizStage) {
    clearTimers();
    const nextQuestions = shuffle(questionsFor(nextStage, 6));
    const opponent = buildOpponent(nextStage, nextQuestions);
    setStage(nextStage);
    setQuestions(nextQuestions);
    setOppName(opponent.name);
    setOppHint(opponent.hint);
    setOppRounds(opponent.rounds);
    setIndex(0);
    setPlayerScore(0);
    setOppScore(0);
    setCombo(0);
    setPicked(null);
    setLogs([]);
    setSaved(null);
    stageRef.current = nextStage;
    questionsRef.current = nextQuestions;
    oppRoundsRef.current = opponent.rounds;
    oppNameRef.current = opponent.name;
    indexRef.current = 0;
    comboRef.current = 0;
    scoreRef.current = 0;
    oppScoreRef.current = 0;
    logsRef.current = [];
    setPhase("matching");
    later(() => setPhase("vs"), 900);
    later(() => {
      setPhase("play");
      startedAt.current = Date.now();
      locked.current = false;
      setRemain(TIME_MS);
    }, 2100);
  }

  function settle(choice: number | null) {
    const current = questionsRef.current[indexRef.current];
    if (locked.current || !current) return;
    locked.current = true;
    const spent = Math.min(TIME_MS, Date.now() - startedAt.current);
    const remainMs = Math.max(0, TIME_MS - spent);
    const correct = choice === current.answer;
    const nextCombo = correct ? comboRef.current + 1 : 0;
    const isLast = indexRef.current === questionsRef.current.length - 1;
    const gained = scoreAnswer(correct, remainMs, nextCombo, isLast);
    const opp = oppRoundsRef.current[indexRef.current] ?? { correct: false, ms: TIME_MS };
    const oppGained = scoreAnswer(opp.correct, Math.max(0, TIME_MS - opp.ms), opp.correct ? 1 : 0, isLast);
    const nextLogs = [...logsRef.current, { id: current.id, choice, correct, ms: spent, gained }];
    comboRef.current = nextCombo;
    scoreRef.current += gained;
    oppScoreRef.current += oppGained;
    logsRef.current = nextLogs;
    setPicked(choice);
    setCombo(nextCombo);
    setPlayerScore(scoreRef.current);
    setOppScore(oppScoreRef.current);
    setLogs(nextLogs);
    setPhase("reveal");
    later(() => {
      if (indexRef.current + 1 >= questionsRef.current.length) {
        writeGhost(stageRef.current, nextLogs);
        setPhase("result");
        void saveQuizMatch({
          stage: stageRef.current,
          player_score: scoreRef.current,
          opponent_score: oppScoreRef.current,
          opponent_name: oppNameRef.current,
          answers: nextLogs,
        })
          .then(() => {
            setSaved("這場結果已記下來。");
            return getQuizLobby().then(setLobby);
          })
          .catch(() => setSaved("這場先記在本機，連線恢復後可再打一場。"));
        return;
      }
      indexRef.current += 1;
      setIndex(indexRef.current);
      setPicked(null);
      setPhase("play");
      startedAt.current = Date.now();
      locked.current = false;
      setRemain(TIME_MS);
    }, 1100);
  }

  useEffect(() => {
    if (phase !== "play") return;
    const tick = window.setInterval(() => {
      const left = Math.max(0, TIME_MS - (Date.now() - startedAt.current));
      setRemain(left);
      if (left <= 0) settle(null);
    }, 80);
    return () => window.clearInterval(tick);
  }, [phase, index, question?.id]);

  useEffect(() => {
    if (phase !== "play") return;
    function onKey(event: KeyboardEvent) {
      const map: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3, A: 0, B: 1, C: 2, D: 3 };
      const choice = map[event.key];
      if (choice == null) return;
      event.preventDefault();
      settle(choice);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, index, question?.id]);

  const resultLabel = useMemo(() => {
    if (playerScore > oppScore) return "你贏了";
    if (playerScore < oppScore) return "這場惜敗";
    return "平手";
  }, [playerScore, oppScore]);

  if (phase === "lobby") {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageHeader title={t("quiz.title")} subtitle={t("quiz.subtitle")} />
        <section className="px-4 py-4">
          <div className="quiz-hero rounded-[22px] px-4 py-5 text-white">
            <p className="text-[12px] text-white/70">一分鐘內的學測搶答</p>
            <h2 className="mt-1 text-[26px] font-semibold tracking-tight">選一關，立刻對戰</h2>
            <p className="mt-2 max-w-[34ch] text-[13.5px] leading-6 text-white/78">
              答對且愈快分數愈高。連續答對有加成。題目是 Axiom 自編練習，不是大考中心試題。
            </p>
            {lobby ? (
              <p className="mt-4 text-[12.5px] tabular-nums text-white/80">
                已打 {lobby.stats.played} 場，勝 {lobby.stats.won} 場，最高 {lobby.stats.best} 分
              </p>
            ) : (
              <p className="mt-4 text-[12.5px] text-white/70">{user ? "正在讀取你的戰績…" : "未登入也可以玩，戰績會記在這台裝置與訪客身分。"}</p>
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {QUIZ_STAGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => startMatch(item.id)}
                className="quiz-stage rounded-2xl border border-black/[0.08] bg-white px-3.5 py-3.5 text-left transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(9,11,16,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950/20 active:scale-[0.98] dark:border-white/[0.1] dark:bg-white/[0.04] dark:focus-visible:ring-white/25"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-semibold">{item.id}</span>
                  <Swords className="h-4 w-4 text-neutral-400" strokeWidth={1.8} />
                </span>
                <span className="mt-1 block text-[12.5px] leading-5 text-neutral-500">{item.hint}</span>
              </button>
            ))}
          </div>
          {lobby?.recent?.length ? (
            <div className="mt-5">
              <p className="text-[13px] font-semibold text-neutral-500">最近對戰</p>
              <ul className="mt-2 space-y-2">
                {lobby.recent.slice(0, 5).map((row) => (
                  <li key={row.id} className="rounded-2xl border border-black/[0.08] px-3.5 py-3 text-[13.5px] dark:border-white/[0.1]">
                    <span className="font-medium">{row.player_name}</span>
                    <span className="text-neutral-500"> · {row.stage} · </span>
                    <span className="tabular-nums">
                      {row.player_score} : {row.opponent_score}
                    </span>
                    <span className="text-neutral-500"> · {row.won ? "勝" : "未勝"}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0d1117] text-white">
      {phase === "matching" || phase === "vs" ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-[13px] text-white/60">{phase === "matching" ? "正在找對手" : "準備搶答"}</p>
          <div className="quiz-vs mt-6 flex w-full max-w-[360px] items-center justify-between gap-3">
            <div className="flex-1 rounded-2xl bg-white/8 px-3 py-4">
              <p className="text-[12px] text-white/55">你</p>
              <p className="mt-1 text-[18px] font-semibold">{user?.name || "挑戰者"}</p>
            </div>
            <p className="text-[20px] font-semibold tracking-tight">VS</p>
            <div className="flex-1 rounded-2xl bg-white/8 px-3 py-4">
              <p className="text-[12px] text-white/55">{stage}</p>
              <p className="mt-1 text-[18px] font-semibold">{oppName}</p>
            </div>
          </div>
          <p className="mt-5 text-[13px] text-white/60">{oppHint}</p>
        </div>
      ) : null}

      {phase === "play" || phase === "reveal" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-5 pt-4">
          <div className="flex items-center justify-between text-[13px] text-white/70">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                locked.current = true;
                setPhase("lobby");
              }}
              className="rounded-full px-2 py-1 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              離開
            </button>
            <span>
              {stage} · 第 {index + 1} / {questions.length} 題
            </span>
            <span className="tabular-nums">{Math.ceil(remain / 1000)} 秒</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="quiz-timer h-full rounded-full bg-[#8B9EFF]" style={{ transform: `scaleX(${remain / TIME_MS})` }} />
          </div>
          <div className="mt-3 flex items-end justify-between">
            <div>
              <p className="text-[12px] text-white/50">你</p>
              <p className="text-[28px] font-semibold tabular-nums leading-none">{playerScore}</p>
            </div>
            {combo > 1 ? <p className="quiz-combo text-[13px] font-semibold text-[#f3d27a]">連對 {combo}</p> : <span />}
            <div className="text-right">
              <p className="text-[12px] text-white/50">{oppName}</p>
              <p className="text-[28px] font-semibold tabular-nums leading-none">{oppScore}</p>
            </div>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-white/40" style={{ width: `${progress}%` }} />
          </div>
          {last ? <p className="mt-3 text-[12.5px] text-[#f3d27a]">關鍵題，得分翻倍</p> : null}
          <h2 className="mt-4 text-[20px] font-semibold leading-8">{question?.prompt}</h2>
          <div className="mt-4 grid gap-2.5">
            {question?.choices.map((choice, choiceIndex) => {
              const show = phase === "reveal";
              const right = choiceIndex === question.answer;
              const mine = picked === choiceIndex;
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={phase !== "play"}
                  onClick={() => settle(choiceIndex)}
                  className={cn(
                    "rounded-2xl border px-4 py-3.5 text-left text-[15px] leading-6 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                    !show && "border-white/10 bg-white/[0.06] hover:bg-white/[0.1] active:scale-[0.99]",
                    show && right && "border-emerald-300/40 bg-emerald-400/20",
                    show && mine && !right && "border-rose-300/40 bg-rose-400/20",
                    show && !mine && !right && "border-white/8 bg-white/[0.03] text-white/55"
                  )}
                >
                  <span className="mr-2 text-white/45">{String.fromCharCode(65 + choiceIndex)}</span>
                  {choice}
                </button>
              );
            })}
          </div>
          {phase === "reveal" && question ? (
            <div className="mt-4 space-y-1.5 text-[13.5px] leading-6 text-white/75">
              <p>
                {picked === question.answer ? "答對了。" : picked == null ? "時間到。" : "這題沒對。"} {question.explain}
              </p>
              <p className="text-white/55">
                {oppName}
                {oppRounds[index]?.correct ? " 這題也答對。" : " 這題沒拿分。"}
              </p>
            </div>
          ) : (
            <p className="mt-4 text-[12.5px] text-white/40">可用 1–4 或 A–D 作答</p>
          )}
        </div>
      ) : null}

      {phase === "result" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6">
          <p className="text-[13px] text-white/60">{stage} 對戰結束</p>
          <h2 className="mt-1 text-[32px] font-semibold tracking-tight">{resultLabel}</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/8 px-4 py-4">
              <p className="text-[12px] text-white/55">你</p>
              <p className="mt-1 text-[30px] font-semibold tabular-nums">{playerScore}</p>
            </div>
            <div className="rounded-2xl bg-white/8 px-4 py-4">
              <p className="text-[12px] text-white/55">{oppName}</p>
              <p className="mt-1 text-[30px] font-semibold tabular-nums">{oppScore}</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2">
            {logs.map((row, rowIndex) => (
              <li key={row.id} className="flex items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2 text-[13px]">
                <span>第 {rowIndex + 1} 題</span>
                <span className={row.correct ? "text-emerald-300" : "text-rose-300"}>{row.correct ? `+${row.gained}` : "0"}</span>
              </li>
            ))}
          </ul>
          {saved ? <p className="mt-4 text-[13px] text-white/65">{saved}</p> : null}
          <div className="mt-auto flex gap-2 pt-5">
            <button
              type="button"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-btn bg-white/10 text-[15px] font-semibold text-white transition hover:bg-white/16 active:translate-y-px"
              onClick={() => setPhase("lobby")}
            >
              回關卡
            </button>
            <button type="button" className={btn("accent", "lg", "flex-1")} onClick={() => startMatch(stage)}>
              再打一場
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

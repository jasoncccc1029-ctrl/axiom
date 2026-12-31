"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ErrorState, LoadingBlock, UploadProgress } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { FileUploader } from "@/components/learning/FileUploader";
import { useVisionAvailable } from "@/lib/vision";
import { ProblemConfirmation } from "@/components/learning/ProblemConfirmation";
import { TeachingModeSelector } from "@/components/learning/TeachingModeSelector";
import { BrainSelector } from "@/components/learning/BrainSelector";
import { Chat, type ChatItem } from "@/components/learning/Chat";
import { ConversationList } from "@/components/learning/ConversationList";
import {
  analyzeVisionImage,
  apiGet,
  apiPostJson,
  deleteConversation,
  getConversation,
  listBrains,
  listConversations,
  type AgentRunResponse,
  type BrainOptionDto,
  type ConversationSummary,
  type LearningOutcomeResponse,
  type Material,
  type NextProblemResponse,
  type PracticeProblem,
  type SystemHealth,
  type VisionAnalyzeResponse,
  type TeachingMode,
} from "@/lib/api";
import { History, MessageSquarePlus } from "lucide-react";
import { TutorStatus, resolveTutorPhase } from "@/components/learning/TutorStatus";
import { useI18n } from "@/lib/i18n";
import { cn, learnerNote } from "@/lib/utils";
import {
  loadBrainPreference,
  saveBrainPreference,
  type BrainId,
} from "@/lib/brain";

const TUTOR_DRAFT_KEY = "axiom_tutor_draft_v1";

type BrainHealth = {
  ok: boolean;
  provider: string;
  model: string | null;
  message: string;
};

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type ChatTurn = ChatItem;

function difficultyLabel(value: number): string {
  if (value < 0.35) return "Easy";
  if (value < 0.55) return "Medium";
  if (value < 0.75) return "Challenging";
  return "Hard";
}

export default function TutorPage() {
  const { push } = useToast();
  const { t } = useI18n();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [brainHealth, setBrainHealth] = useState<BrainHealth | null>(null);
  const [visionOk, setVisionOk] = useState(true);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastFailedPayload, setLastFailedPayload] = useState<{
    content: string;
    imageName?: string;
  } | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const visionAvailable = useVisionAvailable();
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [visionResult, setVisionResult] = useState<VisionAnalyzeResponse | null>(null);
  const [confirmedProblem, setConfirmedProblem] = useState("");
  const [visionConfirmed, setVisionConfirmed] = useState(false);
  const [mode, setMode] = useState<TeachingMode>("tutor");
  const [brain, setBrain] = useState<BrainId>("auto");
  const [brainOptions, setBrainOptions] = useState<BrainOptionDto[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [convLoading, setConvLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [practiceReco, setPracticeReco] = useState<NextProblemResponse | null>(null);
  const [practiceStarted, setPracticeStarted] = useState(false);
  const [practiceProblem, setPracticeProblem] = useState<PracticeProblem | null>(null);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceSubmitting, setPracticeSubmitting] = useState(false);
  const [focusSubject, setFocusSubject] = useState<string | null>(null);
  const [focusTopic, setFocusTopic] = useState<string | null>(null);
  const [focusConcept, setFocusConcept] = useState<string | null>(null);
  const [focusSessionId, setFocusSessionId] = useState<number | null>(null);
  const [evalBannerDismissed, setEvalBannerDismissed] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const selectedIdRef = useRef<number | null>(null);
  const turnsRef = useRef<ChatTurn[]>([]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  useEffect(() => {
    setHistoryOpen(window.matchMedia("(min-width: 768px)").matches);
  }, []);

  useEffect(() => {
    try {
      setBrain(loadBrainPreference());
      const raw = window.localStorage.getItem(TUTOR_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as {
          turns?: ChatTurn[];
          mode?: TeachingMode;
          conversationId?: number | null;
          sessionId?: number | null;
        };
        if (Array.isArray(draft.turns)) {
          setTurns(
            draft.turns.map((t) => ({
              ...t,
              imagePreviewUrl: undefined,
            }))
          );
        }
        if (draft.mode) setMode(draft.mode);
        if (draft.conversationId != null) setConversationId(draft.conversationId);
        if (draft.sessionId != null) setSessionId(draft.sessionId);
      }
    } catch {
      // ignore corrupt draft
    }
    setDraftReady(true);
    void listBrains()
      .then(setBrainOptions)
      .catch(() => setBrainOptions([]));
  }, []);

  const refreshConversations = useCallback(async () => {
    setConvLoading(true);
    try {
      setConversations(await listConversations(40));
    } catch {
      setConversations([]);
    } finally {
      setConvLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!draftReady) return;
    void refreshConversations();
  }, [draftReady, refreshConversations]);

  const openedFromQuery = useRef(false);
  useEffect(() => {
    if (!draftReady || openedFromQuery.current) return;
    const id = Number(new URLSearchParams(window.location.search).get("conversation"));
    if (!Number.isFinite(id) || id <= 0) return;
    openedFromQuery.current = true;
    void openConversation(id);
  }, [draftReady]);

  function startNewConversation() {
    setTurns([]);
    setConversationId(null);
    setSessionId(null);
    setChatError(null);
    setHistoryOpen(false);
    try {
      window.localStorage.removeItem(TUTOR_DRAFT_KEY);
    } catch {
      // ignore
    }
  }

  async function openConversation(id: number) {
    try {
      const detail = await getConversation(id);
      setConversationId(detail.id);
      setSessionId(null);
      setChatError(null);
      setTurns(
        detail.messages
          .filter((m) => m.role === "user" || m.role === "assistant")
          .map((m) => ({
            id: `c-${detail.id}-${m.id}`,
            role: m.role as "user" | "assistant",
            content: m.content,
          }))
      );
      setHistoryOpen(false);
      try {
        window.localStorage.setItem(
          TUTOR_DRAFT_KEY,
          JSON.stringify({
            turns: detail.messages.map((m) => ({
              id: `c-${detail.id}-${m.id}`,
              role: m.role,
              content: m.content,
            })),
            mode,
            conversationId: detail.id,
            sessionId: null,
          })
        );
      } catch {
        // ignore
      }
    } catch (err) {
      push(err instanceof Error ? err.message : "無法載入對話", "error");
    }
  }

  async function removeConversation(id: number) {
    try {
      await deleteConversation(id);
      if (conversationId === id) startNewConversation();
      await refreshConversations();
    } catch (err) {
      push(err instanceof Error ? err.message : "刪除失敗", "error");
    }
  }

  useEffect(() => {
    if (!draftReady) return;
    try {
      const slimTurns = turns.map(({ imagePreviewUrl: _, ...rest }) => {
        void _;
        return rest;
      });
      window.localStorage.setItem(
        TUTOR_DRAFT_KEY,
        JSON.stringify({
          turns: slimTurns.slice(-40),
          mode,
          conversationId,
          sessionId,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [turns, mode, conversationId, sessionId, draftReady]);

  function handleBrainChange(id: BrainId) {
    setBrain(id);
    saveBrainPreference(id);
  }

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const subject = params.get("subject");
      const topic = params.get("topic");
      const concept = params.get("concept");
      const sid = params.get("session_id");
      const mid = params.get("material_id");
      if (subject) setFocusSubject(subject);
      if (topic) setFocusTopic(topic);
      if (concept) setFocusConcept(concept);
      if (sid && !Number.isNaN(Number(sid))) {
        setFocusSessionId(Number(sid));
        setSessionId(Number(sid));
      }
      if (mid && !Number.isNaN(Number(mid))) {
        setSelectedId(Number(mid));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const loadHealth = useCallback(async () => {
    try {
      const health = await apiGet<SystemHealth>("/api/system/health");
      const brain = health.text_brain ?? health.ollama;
      const next: BrainHealth = {
        ok: Boolean(brain?.ok),
        provider: brain?.provider || "unknown",
        model: brain?.model ?? null,
        message: brain?.detail || "Brain 未就緒",
      };
      setBrainHealth(next);
      setVisionOk(Boolean(health.vision?.ok ?? health.vision?.reachable));
      return next;
    } catch {
      const fallback: BrainHealth = {
        ok: false,
        provider: "unknown",
        model: null,
        message: "無法檢查 Brain 狀態，請確認後端已啟動。",
      };
      setBrainHealth(fallback);
      setVisionOk(false);
      return fallback;
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list] = await Promise.all([apiGet<Material[]>("/api/materials"), loadHealth()]);
      setMaterials(list);
      setSelectedId((prev) => {
        if (prev != null) return prev;
        if (focusSubject) {
          const match = list.find(
            (item) => item.subject.toLowerCase() === focusSubject.toLowerCase()
          );
          if (match) return match.id;
        }
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入教材");
    } finally {
      setLoading(false);
    }
  }, [loadHealth, focusSubject]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadPractice = useCallback(async () => {
    setPracticeLoading(true);
    setPracticeError(null);
    try {
      const material = materials.find((m) => m.id === selectedId) ?? null;
      const params = new URLSearchParams();
      const subject = focusSubject || material?.subject || null;
      if (subject) params.set("subject", subject);
      if (focusTopic) params.set("topic", focusTopic);
      if (focusConcept) params.set("concept", focusConcept);
      if (sessionId) params.set("session_id", String(sessionId));
      // Engine resolves recommendation + learning-state server-side; avoid client waterfall.
      const qs = params.toString();
      const data = await apiGet<NextProblemResponse>(
        `/api/student/next-problem${qs ? `?${qs}` : ""}`
      );
      setPracticeReco(data);
      if (data.problem?.subject) setFocusSubject(data.problem.subject);
      if (data.problem?.topic) setFocusTopic(data.problem.topic);
      if (data.problem?.concept) setFocusConcept(data.problem.concept);
    } catch (err) {
      setPracticeError(err instanceof Error ? err.message : "無法載入練習推薦");
    } finally {
      setPracticeLoading(false);
    }
  }, [materials, selectedId, sessionId, focusSubject, focusTopic, focusConcept]);

  useEffect(() => {
    if (!loading && !error) void loadPractice();
  }, [loading, error, loadPractice]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, sending, chatError, visionResult, analyzing]);

  const selected = materials.find((m) => m.id === selectedId) ?? null;

  function clearImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage(null);
    setPreviewUrl(null);
    setImageError(null);
    setUploadPct(null);
    setVisionResult(null);
    setConfirmedProblem("");
    setVisionConfirmed(false);
    setAnalyzing(false);
  }

  async function handlePickImage(file: File | null) {
    if (!visionOk) {
      push("Vision 未就緒（本機 VLM）。仍可文字練習／對話。", "error");
      return;
    }
    clearImage();
    if (!file) return;

    const mime = file.type.toLowerCase();
    if (!ACCEPTED_IMAGE_TYPES.has(mime) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setImageError("僅支援 JPG / JPEG / PNG / WEBP。");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError("圖片過大，上限 5 MB。");
      return;
    }

    const url = URL.createObjectURL(file);
    setImage(file);
    setPreviewUrl(url);
    setImageError(null);
    setAnalyzing(true);
    setUploadPct(0);

    try {
      const result = await analyzeVisionImage(file, setUploadPct);
      setVisionResult(result);
      setConfirmedProblem(result.analysis.problem_text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "圖片分析失敗";
      setImageError(msg);
      push(msg, "error");
    } finally {
      setAnalyzing(false);
      setUploadPct(null);
    }
  }

  async function sendToProvider(
    content: string,
    imageName?: string,
    modeOverride?: TeachingMode
  ) {
    setSending(true);
    setChatError(null);
    setLastFailedPayload(null);
    const effectiveMode = modeOverride ?? mode;

    try {
      const res = await apiPostJson<AgentRunResponse>("/api/agent/run", {
        message: content,
        material_id: selectedIdRef.current,
        problem_id: practiceProblem?.id ?? practiceReco?.problem?.id ?? null,
        confirmed_problem: imageName ? confirmedProblem : null,
        input_type: imageName ? "image" : "text",
        subject:
          practiceProblem?.subject ??
          practiceReco?.problem?.subject ??
          focusSubject ??
          visionResult?.analysis.subject ??
          selected?.subject ??
          null,
        topic:
          practiceProblem?.topic ??
          practiceReco?.problem?.topic ??
          focusTopic ??
          visionResult?.analysis.topic ??
          null,
        mode: effectiveMode,
        conversation_id: conversationId,
        session_id: sessionId,
        provider: brain,
      });

      setTurns((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: res.final_answer,
          model: res.model,
          provider: res.provider,
          trace: res,
          outcomeRecorded: Boolean(res.learning_trace?.mastery_update),
        },
      ]);
      setConversationId(res.conversation_id);
      if (res.session_id) setSessionId(res.session_id);
      clearImage();
      void refreshConversations();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "發送失敗";
      setChatError(msg);
      setLastFailedPayload({ content, imageName });
      push(msg, "error");
      await loadHealth();
    } finally {
      setSending(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() && !image) return;
    if (image && (!visionResult || !visionConfirmed)) {
      push("請先確認題目", "error");
      return;
    }
    const content =
      message.trim() ||
      visionResult?.analysis.problem_text ||
      "（已上傳題目圖片，請依 Vision 分析協助教學）";
    const imageName = image?.name;
    setTurns((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: "user",
        content,
        imageName,
        imagePreviewUrl: previewUrl ?? undefined,
      },
    ]);
    setMessage("");
    await sendToProvider(content, imageName);
  }

  async function handleRetry() {
    if (!lastFailedPayload || sending) return;
    const quotaHit = /額度|過於頻繁|繁忙|rate.?limit/i.test(chatError || "");
    if (quotaHit) {
      // Avoid instantly re-hitting Gemini free-tier RPM; prefer auto failover.
      if (brain === "gemini") {
        setBrain("auto");
        saveBrainPreference("auto");
        push("Gemini 額度緊張，已改為「自動」並稍候再試…", "info");
      } else {
        push("稍候幾秒再重試，避免連續撞到額度上限…", "info");
      }
      await new Promise((r) => setTimeout(r, 4000));
    }
    await sendToProvider(lastFailedPayload.content, lastFailedPayload.imageName);
  }

  async function handleRecordOutcome(turn: ChatTurn, correct: boolean) {
    if (!turn.trace) return;
    setRecordingId(turn.id);
    try {
      const subject =
        practiceProblem?.subject ||
        (turn.trace.learning_trace?.student_state?.subject as string | undefined) ||
        focusSubject ||
        visionResult?.analysis.subject ||
        selected?.subject;
      const topic =
        practiceProblem?.topic ||
        (turn.trace.learning_trace?.student_state?.topic as string | undefined) ||
        focusTopic ||
        visionResult?.analysis.topic;
      if (!subject || !topic) {
        push("缺少科目／主題，無法記錄學習結果。請先從推薦進入練習。", "error");
        return;
      }
      let userAnswer = practiceAnswer.trim();
      if (!userAnswer) {
        const idx = turnsRef.current.findIndex((item) => item.id === turn.id);
        for (let i = idx - 1; i >= 0; i -= 1) {
          if (turnsRef.current[i]?.role === "user") {
            userAnswer = turnsRef.current[i].content;
            break;
          }
        }
      }
      const outcome = await apiPostJson<LearningOutcomeResponse>("/api/learning/outcome", {
        subject,
        topic,
        concept: practiceProblem?.concept ?? focusConcept ?? undefined,
        correct,
        mistake_pattern: correct ? null : "student_marked_incorrect",
        mode: turn.trace.mode,
        session_id: turn.trace.session_id ?? focusSessionId ?? sessionId,
        conversation_id: turn.trace.conversation_id,
        question_id: turn.trace.question_id,
        trace_id: turn.trace.trace_id,
        answer: userAnswer ? userAnswer.slice(0, 500) : null,
        problem_id: practiceProblem ? practiceProblem.id : undefined,
      });
      setTurns((prev) =>
        prev.map((item) =>
          item.id === turn.id
            ? {
                ...item,
                outcomeRecorded: true,
                trace: item.trace
                  ? {
                      ...item.trace,
                      learning_trace: outcome.learning_trace,
                      recommendation: outcome.recommendation,
                    }
                  : item.trace,
              }
            : item
        )
      );
      push(correct ? "對" : "錯", "success");
      if (practiceProblem) {
        setPracticeStarted(false);
        setPracticeAnswer("");
        setPracticeProblem(null);
        await loadPractice();
      }
    } catch (err) {
      push(err instanceof Error ? err.message : "記錄失敗", "error");
    } finally {
      setRecordingId(null);
    }
  }

  function handleStartPractice() {
    if (!practiceReco?.problem) return;
    setPracticeProblem(practiceReco.problem);
    setPracticeStarted(true);
    setPracticeAnswer("");
  }

  async function submitPractice(correct: boolean | null) {
    if (!practiceProblem || practiceSubmitting) return;
    if (correct === null && !practiceAnswer.trim()) {
      push("請作答", "error");
      return;
    }
    setPracticeSubmitting(true);
    try {
      const outcome = await apiPostJson<LearningOutcomeResponse>("/api/learning/outcome", {
        subject: practiceProblem.subject,
        topic: practiceProblem.topic,
        concept: practiceProblem.concept ?? undefined,
        correct: correct ?? undefined,
        mistake_pattern: correct === false ? "practice_incorrect" : null,
        mode: mode === "direct_solve" || mode === "full_solution" ? "tutor" : mode,
        session_id: sessionId,
        answer: practiceAnswer.trim() || null,
        problem_id: practiceProblem.id,
      });
      const checked = Boolean(outcome.bank_verified);
      const resultCorrect = Boolean(
        (outcome.learning_trace?.learning_result as { correct?: boolean } | undefined)?.correct
      );
      push(resultCorrect ? "對" : "錯", checked ? "success" : "info");
      setPracticeStarted(false);
      setPracticeAnswer("");
      setPracticeProblem(null);
      await loadPractice();
    } catch (err) {
      push(err instanceof Error ? err.message : "記錄失敗", "error");
    } finally {
      setPracticeSubmitting(false);
    }
  }

  async function handlePracticeOutcome(correct: boolean) {
    await submitPractice(correct);
  }

  async function handlePracticeSubmit() {
    await submitPractice(null);
  }

  async function askTutorAboutPractice() {
    if (!practiceProblem || sending) return;
    const content = `請用 hint 協助我練習這題（不要直接給答案）：\n${practiceProblem.question}\n\n我的想法：${practiceAnswer.trim() || "（尚未作答）"}`;
    setTurns((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", content },
    ]);
    const hintMode: TeachingMode =
      mode === "direct_solve" || mode === "full_solution" ? "hint" : mode;
    await sendToProvider(content, undefined, hintMode);
  }

  const previewProblem = practiceStarted ? practiceProblem : practiceReco?.problem ?? null;
  const showPracticeBar = Boolean(
    previewProblem ||
      practiceLoading ||
      practiceError ||
      (practiceReco?.message && !practiceReco.message.includes("尚無科目"))
  );

  const tutorPhase = resolveTutorPhase({
    analyzing,
    practiceLoading,
    sending,
    practiceSubmitting,
    recordingId,
  });

  const whyReason = practiceReco?.selection_reason
    ? [
        ...(practiceReco.selection_reason.student_reasons ?? []),
        practiceReco.selection_reason.error_pattern_match
          ? practiceReco.selection_reason.error_concept
            ? `對應錯因概念：${practiceReco.selection_reason.error_concept}`
            : "對應你近期的錯因模式"
          : null,
        practiceReco.selection_reason.recommendation_used
          ? "依目前推薦策略選題"
          : null,
        practiceReco.selection_reason.difficulty_match ? "難度符合目前建議" : null,
      ]
        .filter(Boolean)
        .join(" · ") || "依你的學習狀態選題"
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {loading ? <LoadingBlock rows={4} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading && !error ? (
        <section
          className="surface-ambient relative flex min-h-0 flex-1 overflow-hidden"
          data-active={tutorPhase ? "true" : "false"}
        >
          <ConversationList
            items={conversations}
            activeId={conversationId}
            open={historyOpen}
            loading={convLoading}
            onClose={() => setHistoryOpen(false)}
            onSelect={(id) => void openConversation(id)}
            onNew={startNewConversation}
            onDelete={(id) => void removeConversation(id)}
          />

          <div className="relative z-[1] flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="glass-nav relative flex shrink-0 flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-btn border px-2.5 py-1.5 text-xs transition duration-150",
                historyOpen
                  ? "border-accent-200 bg-accent-50 text-accent-900 dark:border-accent-800 dark:bg-accent-400/15 dark:text-accent-100"
                  : "border-ink-200 bg-white text-ink-600 hover:bg-ink-50 dark:border-white/10 dark:bg-ink-900 dark:text-ink-200 dark:hover:bg-ink-800"
              )}
              title={t("tutor.history")}
            >
              <History className="h-3.5 w-3.5" />
              {t("tutor.history")}
            </button>
            <div className="min-w-0 flex-1">
              {materials.length > 0 ? (
                <label className="block">
                  <span className="sr-only">{t("nav.materials")}</span>
                  <select
                    className="w-full max-w-md truncate rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-900 outline-none ring-accent-400/30 focus:ring-2 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
                    value={selectedId ?? ""}
                    onChange={(e) => setSelectedId(Number(e.target.value))}
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.subject} · {m.title}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="text-sm text-ink-500">
                  Axiom {t("nav.tutor")}
                  <Link href="/materials" className="ml-2 text-accent-700 hover:underline">
                    {t("tutor.uploadShort")}
                  </Link>
                </p>
              )}
              {focusSubject || focusTopic ? (
                <p className="mt-0.5 truncate text-xs text-ink-400">
                  {[focusSubject, focusTopic, focusConcept].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={startNewConversation}
              className="inline-flex items-center gap-1 rounded-btn px-3 py-1.5 text-xs text-ink-500 transition hover:bg-ink-100 hover:text-ink-800 dark:hover:bg-white/[0.06] dark:hover:text-ink-100"
              title={t("tutor.newChat")}
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              {t("tutor.newChat")}
            </button>
          </div>

          {showPracticeBar ? (
            <div className="glass-inset shrink-0 rounded-none border-x-0 border-t-0 px-4 py-2.5 sm:px-5">
              {practiceLoading ? (
                <p className="text-sm text-ink-400">正在依你的學習狀態選題…</p>
              ) : null}
              {practiceError ? (
                <ErrorState message={practiceError} onRetry={() => void loadPractice()} />
              ) : null}
              {!practiceLoading && !previewProblem && practiceReco?.message ? (
                <p className="text-sm text-ink-500 dark:text-ink-400">
                  {learnerNote(
                    practiceReco.message,
                    "這個科目還沒有題庫題目，可以直接在下方提問。"
                  )}{" "}
                  <Link
                    href="/home"
                    className="font-medium text-accent-700 hover:text-ink-950"
                  >
                    回總覽看推薦 →
                  </Link>
                </p>
              ) : null}

              {previewProblem && !practiceStarted ? (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900 dark:text-ink-50">
                      {previewProblem.topic}
                      {previewProblem.concept ? ` · ${previewProblem.concept}` : ""}
                      <span className="font-normal text-ink-400">
                        {` · ${difficultyLabel(previewProblem.difficulty)}`}
                      </span>
                    </p>
                    {whyReason ? (
                      <details className="mt-1 text-xs text-ink-500">
                        <summary className="cursor-pointer select-none hover:text-ink-700 dark:hover:text-ink-200">
                          為什麼出這題
                        </summary>
                        <p className="mt-1 leading-relaxed text-ink-600 dark:text-ink-300">{whyReason}</p>
                      </details>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadPractice()}
                    disabled={practiceLoading}
                    className="text-xs text-ink-400 hover:text-ink-700 disabled:opacity-40 dark:hover:text-ink-200"
                  >
                    換題
                  </button>
                  <button
                    type="button"
                    onClick={handleStartPractice}
                    className="btn-primary px-4 py-2"
                  >
                    開始
                  </button>
                </div>
              ) : null}

              {previewProblem && practiceStarted ? (
                <div className="max-h-[28vh] space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-ink-400">
                      {previewProblem.topic}
                      {previewProblem.concept ? ` · ${previewProblem.concept}` : ""}
                      {` · ${difficultyLabel(previewProblem.difficulty)}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadPractice()}
                      disabled={practiceLoading}
                      className="shrink-0 text-xs text-ink-400 hover:text-ink-700 disabled:opacity-40 dark:hover:text-ink-200"
                    >
                      換題
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-900 dark:text-ink-50">
                    {practiceProblem?.question}
                  </p>
                  <textarea
                    value={practiceAnswer}
                    onChange={(e) => setPracticeAnswer(e.target.value)}
                    placeholder="作答"
                    rows={2}
                    className="field min-h-0"
                    disabled={practiceSubmitting}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePracticeSubmit()}
                      disabled={practiceSubmitting || !practiceAnswer.trim()}
                      className="btn-primary px-3 py-1.5"
                    >
                      提交
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePracticeOutcome(true)}
                      disabled={practiceSubmitting}
                      className="btn-ghost px-3 py-1.5"
                    >
                      對
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePracticeOutcome(false)}
                      disabled={practiceSubmitting}
                      className="btn-ghost px-3 py-1.5"
                    >
                      錯
                    </button>
                    <button
                      type="button"
                      onClick={() => void askTutorAboutPractice()}
                      disabled={sending || practiceSubmitting}
                      className="btn-ghost px-3 py-1.5"
                    >
                      提示
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="scroll-soft min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth px-4 py-6 sm:px-6">
            {focusSessionId && !evalBannerDismissed ? (
              <div className="mx-auto mb-6 flex max-w-3xl items-start justify-between gap-3 rounded-xl border border-accent-200 bg-accent-50/80 px-3 py-2.5 text-sm text-accent-950 dark:border-accent-800 dark:bg-accent-950/40 dark:text-accent-100">
                <p>
                  試驗模式 · {[focusSubject, focusTopic].filter(Boolean).join(" · ")}
                  {` · session #${focusSessionId}`}
                </p>
                <button
                  type="button"
                  onClick={() => setEvalBannerDismissed(true)}
                  className="text-xs text-accent-800 hover:underline dark:text-accent-200"
                >
                  關閉
                </button>
              </div>
            ) : null}
            {turns.length === 0 && !sending ? (
              <div className="mx-auto flex min-h-[42vh] max-w-xl flex-col justify-center px-1">
                <p className="text-3xl font-semibold leading-[1.15] tracking-tight text-ink-900 dark:text-ink-50 sm:text-4xl">
                  {focusSubject && focusTopic
                    ? [focusSubject, focusTopic].filter(Boolean).join(" · ")
                    : t("tutor.start")}
                </p>
                <p className="mt-2 max-w-md text-sm leading-6 text-ink-500 dark:text-ink-400">
                  {previewProblem && !practiceStarted
                    ? "按開始練習，或直接提問。"
                    : t("tutor.startHint")}
                </p>
                {!previewProblem ? (
                  <div className="mt-6 flex flex-col gap-2">
                    {[
                      "請用提問帶我理解二次函數的頂點，先不要給完整答案。",
                      "出一題一元二次方程式，我做完後再幫我看錯在哪。",
                      "用一個生活例子說明斜率，然後給我一題練習。",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => {
                          setMessage(prompt);
                          composerRef.current?.focus();
                        }}
                        className="glass-card px-4 py-3.5 text-left text-sm leading-relaxed text-ink-700 dark:text-ink-200"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <Chat
              turns={turns}
              onRecordOutcome={(turn, correct) => void handleRecordOutcome(turn, correct)}
              recordingId={recordingId}
              allowOutcomeMark={Boolean(
                (focusSubject && focusTopic) ||
                  practiceProblem ||
                  practiceReco?.problem
              )}
            />
            <TutorStatus phase={tutorPhase} />
            {chatError ? (
              <div className="mx-auto mt-4 max-w-3xl">
                <ErrorState message={chatError} onRetry={handleRetry} />
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="sticky bottom-0 z-[2] shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6"
          >
            {analyzing || uploadPct !== null ? (
              <div className="mb-3">
                <UploadProgress percent={uploadPct ?? 15} />
              </div>
            ) : null}

            {imageError ? (
              <div className="mb-3">
                <ErrorState message={imageError} onRetry={clearImage} />
              </div>
            ) : null}

            {image && previewUrl ? (
              <div className="mb-3 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt=""
                  className="h-12 w-12 rounded-xl object-cover"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  className="text-xs text-red-600/90 hover:underline"
                >
                  移除
                </button>
              </div>
            ) : null}

            {visionResult ? (
              <div className="mb-3">
                <ProblemConfirmation
                  value={confirmedProblem}
                  onChange={(value) => {
                    setConfirmedProblem(value);
                    setVisionConfirmed(false);
                  }}
                  confirmed={visionConfirmed}
                  onConfirm={() => setVisionConfirmed(true)}
                  disabled={sending}
                />
              </div>
            ) : null}

            <div className="mx-auto max-w-3xl">
              <div className="glass-ai rounded-container p-2">
                <textarea
                  ref={composerRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (!sending && !analyzing) {
                        void handleSend(e as unknown as React.FormEvent);
                      }
                    }
                  }}
                  placeholder={t("tutor.message")}
                  rows={2}
                  className="max-h-40 min-h-[52px] w-full resize-none bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-ink-900 outline-none placeholder:text-ink-400 dark:text-ink-100"
                  disabled={sending || analyzing}
                />
                <div className="flex flex-wrap items-center gap-2 px-1 pb-1 pt-0.5">
                  {visionAvailable ? (
                    <FileUploader
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onSelect={(file) => void handlePickImage(file)}
                      disabled={sending || analyzing}
                      label={t("tutor.attach")}
                      iconOnly
                    />
                  ) : null}
                  <TeachingModeSelector value={mode} onChange={setMode} disabled={sending} />
                  <BrainSelector
                    value={brain}
                    options={brainOptions}
                    onChange={handleBrainChange}
                    disabled={sending}
                    compact
                  />
                  <div className="flex-1" />
                  <button
                    type="submit"
                    disabled={sending || analyzing || (!message.trim() && !image)}
                    className="btn-primary px-4 py-2 disabled:opacity-40"
                  >
                    {sending ? "…" : t("tutor.send")}
                  </button>
                </div>
              </div>
              {brainHealth && !brainHealth.ok ? (
                <p className="mt-1.5 text-center text-[11px] text-ink-400">{brainHealth.message}</p>
              ) : null}
            </div>
          </form>
          </div>
        </section>
      ) : null}
    </div>
  );
}

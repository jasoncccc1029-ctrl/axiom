"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/PageHeader";
import { FileUploader } from "@/components/learning/FileUploader";
import { VisionResultCard } from "@/components/learning/VisionResultCard";
import { ErrorState, LoadingBlock, UploadProgress } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useI18n } from "@/lib/i18n";
import { useVisionAvailable } from "@/lib/vision";
import { VerificationBadge } from "@/components/learning/VerificationBadge";
import { RichMessage } from "@/components/learning/RichMessage";
import {
  analyzeVisionImage,
  apiGet,
  apiPostJson,
  type ProblemSolveResponse,
  type RecommendationsResponse,
  type VisionAnalyzeResponse,
} from "@/lib/api";

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SUBJECT_OPTIONS = ["高二數學", "物理", "英文", "程式"] as const;

function mapVisionSubject(raw: string | null | undefined): string | null {
  const value = (raw || "").trim().toLowerCase();
  if (!value) return null;
  if (SUBJECT_OPTIONS.includes(raw as (typeof SUBJECT_OPTIONS)[number])) return raw as string;
  if (value.includes("math") || value.includes("數學")) return "高二數學";
  if (value.includes("phys") || value.includes("物理")) return "物理";
  if (value.includes("eng") || value.includes("英文") || value.includes("english")) return "英文";
  if (value.includes("program") || value.includes("code") || value.includes("程式")) return "程式";
  return null;
}

export default function SolverPage() {
  const { push } = useToast();
  const { t } = useI18n();
  const visionAvailable = useVisionAvailable();
  const [problem, setProblem] = useState("");
  const [subject, setSubject] = useState("高二數學");
  const [topic, setTopic] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProblemSolveResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [visionResult, setVisionResult] = useState<VisionAnalyzeResponse | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qSubject = params.get("subject");
    const qTopic = params.get("topic");
    if (qSubject?.trim()) setSubject(qSubject.trim());
    if (qTopic?.trim()) setTopic(qTopic.trim());

    void (async () => {
      if (qSubject?.trim()) return;
      try {
        const recs = await apiGet<RecommendationsResponse>("/api/recommendations");
        const top = recs.recommendations[0];
        if (top?.subject) setSubject(top.subject);
        if (top?.topic && !qTopic?.trim()) setTopic(top.topic);
      } catch {
        /* keep defaults */
      }
    })();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function clearImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setVisionResult(null);
    setImageError(null);
    setUploadPct(null);
    setAnalyzing(false);
  }

  async function handleImageSelect(file: File) {
    const mime = file.type.toLowerCase();
    if (!ACCEPTED_IMAGE_TYPES.has(mime) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setImageError("僅支援 JPG / JPEG / PNG / WEBP。");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError("圖片過大，上限 5 MB。");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setImageError(null);
    setVisionResult(null);
    setAnalyzing(true);
    setUploadPct(0);
    setResult(null);
    setError(null);

    try {
      const analyzed = await analyzeVisionImage(file, setUploadPct);
      setVisionResult(analyzed);
      const text =
        analyzed.analysis.problem_text?.trim() ||
        analyzed.analysis.diagram_description?.trim() ||
        "";
      if (text) {
        setProblem(text);
        push("題目已從圖片辨識，可直接解題或先修改文字。", "success");
      } else {
        push("已上傳圖片，但未能辨識題目文字，請手動輸入或改拍清楚一點。", "error");
      }
      const mapped = mapVisionSubject(analyzed.analysis.subject);
      if (mapped) setSubject(mapped);
      if (analyzed.analysis.topic) setTopic(analyzed.analysis.topic);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "圖片分析失敗";
      setImageError(msg);
      push(msg, "error");
    } finally {
      setAnalyzing(false);
      setUploadPct(null);
    }
  }

  async function handleSolve(e: React.FormEvent) {
    e.preventDefault();
    if (!problem.trim()) {
      push(previewUrl ? "請等待圖片辨識完成，或手動輸入題目" : visionAvailable ? "請輸入題目或上傳圖片" : "請輸入題目", "error");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await apiPostJson<ProblemSolveResponse>("/api/problems/solve", {
        problem: problem.trim(),
        subject,
        topic: topic || undefined,
      });
      setResult(data);
      if (data.subject) setSubject(data.subject);
      if (data.topic) setTopic(data.topic);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "解題失敗";
      setError(msg);
      push(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  const tutorHref = `/tutor?subject=${encodeURIComponent(subject)}${
    topic ? `&topic=${encodeURIComponent(topic)}` : ""
  }`;
  const busy = loading || analyzing;

  return (
    <div>
      <PageHeader
        title={t("solver.title")}
        subtitle={t("solver.subtitle")}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form onSubmit={handleSolve} className="panel space-y-4 p-5">
          <div>
            <span className="mb-2 block text-xs text-ink-400">{t("solver.subject")}</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("solver.subject")}>
              {SUBJECT_OPTIONS.map((item) => {
                const active = subject === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSubject(item)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm transition",
                      active
                        ? "bg-ink-950 text-white dark:bg-ink-100 dark:text-ink-950"
                        : "bg-ink-50 text-ink-600 hover:bg-ink-100 dark:bg-ink-800 dark:text-ink-200 dark:hover:bg-ink-700"
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-400">{t("solver.topic")}</span>
            <input
              value={topic ?? ""}
              onChange={(e) => setTopic(e.target.value.trim() ? e.target.value : null)}
              placeholder={t("solver.topicPlaceholder")}
              className="field"
            />
          </label>

          <div className="block text-sm">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs text-ink-400">{t("solver.problem")}</span>
              {visionAvailable ? (
                <FileUploader
                  accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  label={t("solver.upload")}
                  disabled={busy}
                  onSelect={(file) => void handleImageSelect(file)}
                />
              ) : null}
            </div>
            <textarea
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              rows={8}
              placeholder={t("solver.problem")}
              disabled={analyzing}
              className="field disabled:opacity-60"
            />
          </div>

          {previewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-ink-100 bg-ink-50/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={t("solver.preview")}
                className="max-h-56 w-full object-contain bg-white"
              />
              <button
                type="button"
                onClick={clearImage}
                disabled={busy}
                className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink-600 shadow-sm hover:text-ink-950 disabled:opacity-50"
                aria-label={t("solver.removeImage")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          {analyzing || uploadPct !== null ? (
            <UploadProgress percent={uploadPct ?? 15} label={t("solver.recognizingProblem")} />
          ) : null}

          {imageError ? <ErrorState message={imageError} onRetry={() => setImageError(null)} /> : null}

          {visionResult ? <VisionResultCard result={visionResult.analysis} /> : null}

          <button
            type="submit"
            disabled={busy || !problem.trim()}
            className="btn-primary disabled:opacity-60"
          >
            {analyzing ? t("solver.recognizing") : loading ? t("solver.solving") : t("solver.solve")}
          </button>
        </form>

        <div className="space-y-4">
          {loading ? <LoadingBlock rows={5} /> : null}
          {error ? <ErrorState message={error} onRetry={() => setError(null)} /> : null}
          {!loading && !result && !error ? (
            <div className="rounded-card border border-dashed border-ink-200 px-5 py-16 text-sm leading-6 text-ink-400 dark:border-white/[0.08]">
              {t("solver.empty")}
            </div>
          ) : null}
          {!loading && result ? (
            <div className="space-y-4">
              <section className="panel p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] text-ink-400">
                    {t("solver.problem")}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-ink-500 hover:text-ink-900 dark:hover:text-ink-100"
                      onClick={() => {
                        const text = Array.from(new Set([result.final_answer, result.proposed_solution]))
                          .filter(Boolean)
                          .join("\n\n");
                        void navigator.clipboard.writeText(text).then(
                          () => push(t("solver.copied"), "success"),
                          () => push(t("solver.copyFailed"), "error")
                        );
                      }}
                    >
                      {t("solver.copy")}
                    </button>
                    <VerificationBadge status={result.verification_status} />
                  </div>
                </div>
                <div className="mt-3 text-[15px] leading-7 text-ink-600 dark:text-ink-300">
                  <RichMessage content={result.problem} />
                </div>
                <div className="mt-6 border-t border-ink-100 pt-5 dark:border-white/[0.06]">
                  <p className="text-[12px] text-ink-400">
                    {t("solver.answer")}
                  </p>
                  <div className="mt-2 text-[15px] leading-7 text-ink-900 dark:text-ink-50">
                    <RichMessage content={result.final_answer} />
                  </div>
                  {result.verification_status === "PARTIALLY_VERIFIED" ? (
                    <p className="mt-3 text-sm leading-6 text-amber-700 dark:text-amber-200">
                      {t("solver.mismatch")}
                    </p>
                  ) : null}
                </div>
              </section>
              {result.proposed_solution && result.proposed_solution !== result.final_answer ? (
                <section className="panel p-5 sm:p-6">
                  <p className="text-[12px] text-ink-400">
                    {t("solver.process")}
                  </p>
                  <div className="mt-3 text-[15px] leading-7 text-ink-700 dark:text-ink-200">
                    <RichMessage content={result.proposed_solution} />
                  </div>
                </section>
              ) : null}
              <Link
                href={tutorHref}
                className="inline-flex text-sm font-medium text-accent-600 hover:text-ink-950 dark:text-accent-300 dark:hover:text-white"
              >
                {t("solver.continueTutor")}
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

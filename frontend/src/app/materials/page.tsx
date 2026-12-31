"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState, ErrorState, LoadingBlock, UploadProgress } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useI18n } from "@/lib/i18n";
import { useVisionAvailable } from "@/lib/vision";
import {
  apiDelete,
  apiGet,
  apiPostJson,
  uploadMaterial,
  type Material,
} from "@/lib/api";

const BASE_SUBJECTS = ["高二數學", "英文", "物理", "程式"];

export default function MaterialsPage() {
  const { t } = useI18n();
  const { push } = useToast();
  const [items, setItems] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(BASE_SUBJECTS[0]);
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const visionAvailable = useVisionAvailable();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("全部");

  const subjects = useMemo(() => {
    const fromItems = items.map((item) => item.subject).filter(Boolean);
    return Array.from(new Set([...BASE_SUBJECTS, ...fromItems]));
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (subjectFilter !== "全部" && item.subject !== subjectFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.subject} ${item.description ?? ""}`.toLowerCase().includes(q);
    });
  }, [items, query, subjectFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await apiGet<Material[]>("/api/materials"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      push("請輸入標題", "error");
      return;
    }
    if (file && !visionAvailable && !/\.pdf$/i.test(file.name)) {
      push("目前只支援 PDF 檔案", "error");
      return;
    }

    try {
      setUploading(true);
      setProgress(0);
      if (file) {
        const form = new FormData();
        form.append("file", file);
        form.append("title", title.trim());
        form.append("subject", subject);
        if (description.trim()) form.append("description", description.trim());
        await uploadMaterial(form, setProgress);
      } else {
        await apiPostJson<Material>("/api/materials", {
          title: title.trim(),
          subject,
          description: description.trim() || null,
        });
        setProgress(100);
      }
      setOpen(false);
      setTitle("");
      setDescription("");
      setFile(null);
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "新增失敗", "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("確定刪除此教材？")) return;
    try {
      await apiDelete(`/api/materials/${id}`);
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "刪除失敗", "error");
    }
  }

  return (
    <div>
      <PageHeader
        title={t("page.materialsTitle")}
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="btn-primary"
          >
            {t("common.add")}
          </button>
        }
      />

      {loading ? <LoadingBlock rows={4} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="還沒有教材"
          action={
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="btn-primary"
            >
              新增教材
            </button>
          }
        />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋"
            className="field sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {["全部", ...subjects.filter((s) => items.some((item) => item.subject === s))].map(
              (name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSubjectFilter(name)}
                  className={
                    subjectFilter === name
                      ? "rounded-btn bg-ink-950 px-3 py-1 text-xs text-white dark:bg-ink-100 dark:text-ink-950"
                      : "rounded-btn px-3 py-1 text-xs text-ink-500 hover:bg-ink-100 dark:hover:bg-white/[0.06]"
                  }
                >
                  {name}
                </button>
              )
            )}
          </div>
        </div>
      ) : null}

      {!loading && !error && items.length > 0 && visible.length === 0 ? (
        <EmptyState title="沒有符合的教材" />
      ) : null}

      {!loading && !error && visible.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item, i) => (
            <article
              key={item.id}
              className="panel flex flex-col p-5 animate-fadeUp"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium tracking-wide text-accent-700 dark:text-accent-300">
                    {item.subject}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink-950 dark:text-ink-50">
                    {item.title}
                  </h2>
                </div>
                {item.file_type === "pdf" && item.ingestion_status && item.ingestion_status !== "ready" ? (
                  <span className="rounded-lg bg-ink-50 px-2 py-1 text-xs text-ink-500 dark:bg-ink-800 dark:text-ink-300">
                    {item.ingestion_status}
                  </span>
                ) : null}
              </div>
              {item.description ? (
                <p className="mt-3 flex-1 text-sm text-ink-500 dark:text-ink-400">
                  {item.description}
                </p>
              ) : (
                <div className="flex-1" />
              )}
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink-100/80 pt-4 dark:border-ink-700/80">
                <span className="text-xs text-ink-400">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/tutor?subject=${encodeURIComponent(item.subject)}&material_id=${item.id}`}
                    className="text-sm font-medium text-accent-700 hover:text-ink-950 dark:text-accent-300 dark:hover:text-white"
                  >
                    用此教材練習 →
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="text-sm text-red-600 transition hover:text-red-800"
                  >
                    刪除
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/40 p-4 backdrop-blur-md sm:items-center">
          <form
            onSubmit={handleSubmit}
            className="glass-modal relative w-full max-w-lg rounded-modal p-6 animate-modalIn md:p-7"
          >
            <h2 className="text-xl font-semibold tracking-tight text-ink-950 dark:text-ink-50">
              新增教材
            </h2>

            <div className="mt-5 space-y-4">
              <label className="block text-sm">
                <span className="label-quiet">標題</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="field"
                  placeholder="標題"
                />
              </label>
              <label className="block text-sm">
                <span className="label-quiet">科目</span>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="field"
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="label-quiet">描述</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="field"
                  placeholder="描述"
                />
              </label>
              <label className="block text-sm">
                <span className="label-quiet">{visionAvailable ? "檔案" : "檔案（PDF）"}</span>
                <input
                  type="file"
                  accept={visionAvailable ? ".pdf,image/*" : ".pdf,application/pdf"}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-ink-600 file:mr-3 file:rounded-lg file:border-0 file:bg-ink-950 file:px-3 file:py-2 file:text-white dark:text-ink-300 dark:file:bg-ink-100 dark:file:text-ink-950"
                />
              </label>
              {uploading ? <UploadProgress percent={progress} /> : null}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-ghost"
                disabled={uploading}
              >
                取消
              </button>
              <button type="submit" disabled={uploading} className="btn-primary">
                {uploading ? "…" : "儲存"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

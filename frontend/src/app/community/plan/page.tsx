"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { CommunityNav } from "@/components/community/CommunityNav";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import {
  applyPlanTemplate,
  BOARDS,
  createTask,
  deleteTask,
  formatDay,
  listPlan,
  updateTask,
  type StudyTask,
} from "@/lib/community";

export default function PlanPage() {
  const { push } = useToast();
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTasks(await listPlan());
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入計畫");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const doneCount = tasks.filter((task) => task.done).length;

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await createTask({
        subject,
        title,
        due_on: dueOn || null,
      });
      setTasks((prev) => [...prev, created].sort(sortTasks));
      setTitle("");
      setDueOn("");
    } catch (err) {
      push(err instanceof Error ? err.message : "新增失敗", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(task: StudyTask) {
    try {
      const next = await updateTask(task.id, { done: !task.done });
      setTasks((prev) => prev.map((item) => (item.id === task.id ? next : item)).sort(sortTasks));
    } catch (err) {
      push(err instanceof Error ? err.message : "更新失敗", "error");
    }
  }

  async function remove(task: StudyTask) {
    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((item) => item.id !== task.id));
    } catch (err) {
      push(err instanceof Error ? err.message : "刪除失敗", "error");
    }
  }

  async function applyTemplate() {
    setSaving(true);
    try {
      setTasks(await applyPlanTemplate());
    } catch (err) {
      push(err instanceof Error ? err.message : "套用失敗", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <CommunityNav />
      <PageHeader
        title="計畫表"
        subtitle={
          tasks.length
            ? `完成 ${doneCount} / ${tasks.length}。未登入時存在這台瀏覽器的訪客，登入後改存在帳號，兩邊不會自動合併。`
            : "先放進考前四週會做的事，再改成你自己的順序。"
        }
        action={
          <button type="button" className="btn-ghost" onClick={() => void applyTemplate()} disabled={saving}>
            套用考前四週
          </button>
        }
      />

      <form onSubmit={onCreate} className="panel mb-6 grid gap-3 p-4 sm:grid-cols-[8rem_1fr_9rem_auto]">
        <select className="field" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">科目</option>
          {BOARDS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <input
          className="field"
          placeholder="這週要完成的一件事"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input className="field" type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
        <button type="submit" className="btn-primary" disabled={saving}>
          加入
        </button>
      </form>

      {loading ? <LoadingBlock rows={4} /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && tasks.length === 0 ? (
        <EmptyState
          title="計畫還是空的"
          action={
            <button type="button" className="btn-primary" onClick={() => void applyTemplate()}>
              套用考前四週
            </button>
          }
        />
      ) : null}

      {!loading && !error && tasks.length > 0 ? (
        <ul className="space-y-2">
          {tasks.map((task) => (
            <li key={task.id} className="panel flex items-start gap-3 px-4 py-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={task.done}
                onChange={() => void toggle(task)}
                aria-label={task.title}
              />
              <div className="min-w-0 flex-1">
                <p className={task.done ? "text-sm text-ink-400 line-through" : "text-sm text-ink-950 dark:text-ink-50"}>
                  {task.title}
                </p>
                <p className="mt-1 text-xs text-ink-400">
                  {[task.subject, task.due_on ? formatDay(task.due_on) : ""].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                className="text-xs text-ink-400 hover:text-red-600"
                onClick={() => void remove(task)}
              >
                刪除
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function sortTasks(a: StudyTask, b: StudyTask) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  const ad = a.due_on ?? "9999-99-99";
  const bd = b.due_on ?? "9999-99-99";
  if (ad !== bd) return ad < bd ? -1 : 1;
  return a.id - b.id;
}

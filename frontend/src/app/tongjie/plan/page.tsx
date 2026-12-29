"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, ListChecks, Trash2 } from "lucide-react";
import { BlockSkeleton, Button, Chip, EmptyState, FIELD, GLASS, LINE, PageHeader, SectionLabel, Tag, ChipRow, btn } from "@/components/tongjie/ui";
import {
  applyPlanTemplate,
  createTask,
  deleteTask,
  formatDay,
  listPlan,
  SUBJECTS,
  updateTask,
  type StudyTask,
} from "@/lib/community";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function TongjiePlanPage() {
  const { t } = useI18n();
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("數學A");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTasks(await listPlan());
    } catch (err) {
      setError(err instanceof Error ? err.message : "載入失敗");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const open = tasks.filter((task) => !task.done);
  const done = tasks.filter((task) => task.done);
  const tonight = open[0];
  const pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0;

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = await createTask({
        subject,
        title: title.trim(),
        due_on: taipeiDay(),
      });
      setTasks((prev) => [...prev, created].sort(sortTasks));
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "沒有加進去");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(task: StudyTask) {
    try {
      const next = await updateTask(task.id, { done: !task.done });
      setTasks((prev) => prev.map((item) => (item.id === task.id ? next : item)).sort(sortTasks));
    } catch (err) {
      setError(err instanceof Error ? err.message : "沒有更新");
    }
  }

  async function remove(task: StudyTask) {
    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((item) => item.id !== task.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "沒有刪除");
    }
  }

  async function applyTemplate() {
    setSaving(true);
    setError(null);
    try {
      setTasks(await applyPlanTemplate());
    } catch (err) {
      setError(err instanceof Error ? err.message : "沒有放進計畫");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={t("page.planTitle")}
        subtitle={t("page.planTonight")}
        right={
          tasks.length > 0 ? (
            <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-1 font-mono text-[12px] tabular-nums text-neutral-600 dark:bg-white/[0.07] dark:text-neutral-300">
              {done.length}/{tasks.length}
            </span>
          ) : null
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? <BlockSkeleton count={3} className="h-16" /> : null}
        {error ? <p className="px-4 py-3 text-[14px] text-red-600 dark:text-red-400">{error}</p> : null}
        {!loading && tonight ? (
          <section className="px-4 pt-4">
            <div className={cn("rounded-2xl border p-5", LINE)}>
              <p className="text-[12px] font-medium text-accent-600 dark:text-accent-300">現在做這件</p>
              <p className="mt-2 text-[20px] font-semibold leading-8 tracking-tight">{tonight.title}</p>
              <p className="mt-1 text-[13px] text-neutral-500">
                {[tonight.subject, tonight.due_on ? formatDay(tonight.due_on) : ""].filter(Boolean).join(" · ")}
              </p>
              <button
                type="button"
                onClick={() => void toggle(tonight)}
                className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-btn bg-accent-600 px-5 text-[14px] font-semibold text-white transition duration-150 hover:bg-accent-700 active:translate-y-px"
              >
                <Check className="h-4 w-4" strokeWidth={2.5} />
                做完了
              </button>
            </div>
            {tasks.length > 1 ? (
              <div className="mt-3 flex items-center gap-3">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-white/[0.08]">
                  <span className="block h-full origin-left rounded-full bg-accent-600" style={{ transform: `scaleX(${pct / 100})` }} />
                </span>
                <span className="font-mono text-[12px] tabular-nums text-neutral-500">{pct}%</span>
              </div>
            ) : null}
          </section>
        ) : null}
        {!loading && tasks.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="計畫還是空的"
            hint="先放進考前四週會做的事，再改成你自己的順序。"
            action={
              <Button variant="accent" size="md" onClick={() => void applyTemplate()} disabled={saving}>
                放入考前四週
              </Button>
            }
          />
        ) : null}
        {open.length > 1 ? (
          <>
            <SectionLabel right={<span className="text-[12.5px] tabular-nums text-neutral-400">{open.length - 1}</span>}>接下來</SectionLabel>
            <ul>
              {open.slice(1).map((task) => (
                <TaskRow key={task.id} task={task} onToggle={toggle} onRemove={remove} />
              ))}
            </ul>
          </>
        ) : null}
        {done.length > 0 ? (
          <div>
            <SectionLabel right={<span className="text-[12.5px] tabular-nums text-neutral-400">{done.length}</span>}>做完了</SectionLabel>
            <ul>
              {done.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={toggle} onRemove={remove} />
              ))}
            </ul>
          </div>
        ) : null}
        {!loading && tasks.length > 0 ? (
          <div className="px-4 pb-2 pt-4">
            <button
              type="button"
              onClick={() => void applyTemplate()}
              disabled={saving}
              className={btn("soft", "sm", "w-full sm:w-auto")}
            >
              補上考前四週還沒放的項目
            </button>
          </div>
        ) : null}
        <p className="px-4 pb-6 pt-3 text-[12px] leading-5 text-neutral-400">
          沒登入時存在這台瀏覽器。登入後改存在帳號，兩邊不會自動合併。
        </p>
      </div>
      <form onSubmit={add} className={cn("shrink-0 border-t pb-3 pt-1", LINE, GLASS)}>
        <ChipRow className="py-2">
          {SUBJECTS.map((name) => (
            <Chip key={name} active={subject === name} tone="accent" onClick={() => setSubject(name)}>
              {name}
            </Chip>
          ))}
        </ChipRow>
        <div className="flex gap-2 px-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="今晚要留下的那一題"
            className={cn(FIELD, "flex-1")}
          />
          <Button type="submit" variant="accent" size="md" disabled={saving || !title.trim()}>
            加入
          </Button>
        </div>
      </form>
    </div>
  );
}

function TaskRow({
  task,
  onToggle,
  onRemove,
}: {
  task: StudyTask;
  onToggle: (task: StudyTask) => void;
  onRemove: (task: StudyTask) => void;
}) {
  return (
    <li className={cn("group flex items-center gap-3 border-b px-4 py-3 transition-colors duration-150 hover:bg-neutral-50 dark:hover:bg-white/[0.03]", LINE)}>
      <button
        type="button"
        onClick={() => onToggle(task)}
        aria-label={task.done ? "改回未完成" : "標成做完"}
        className={cn(
          "flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition duration-150 active:scale-90",
          task.done
            ? "border-accent-600 bg-accent-600 text-white"
            : "border-neutral-300 hover:border-blue-500 dark:border-neutral-600"
        )}
      >
        {task.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn("text-[15px] leading-6", task.done && "text-neutral-400 line-through decoration-neutral-300 dark:text-neutral-500 dark:decoration-neutral-600")}>{task.title}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-neutral-500">
          {task.subject ? <Tag>{task.subject}</Tag> : null}
          {task.due_on ? <span className="tabular-nums">{formatDay(task.due_on)}</span> : null}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(task)}
        aria-label="刪除"
        title="刪除"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-400 transition duration-150 hover:bg-rose-50 hover:text-rose-600 active:scale-90 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}

function sortTasks(a: StudyTask, b: StudyTask) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  const ad = a.due_on ?? "9999-99-99";
  const bd = b.due_on ?? "9999-99-99";
  if (ad !== bd) return ad < bd ? -1 : 1;
  return a.id - b.id;
}

function taipeiDay(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}

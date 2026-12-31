"use client";

import { FormEvent, useState } from "react";
import {
  fetchOwnerFeedback,
  fetchUsageSummary,
  type OwnerFeedback,
  type UsageSpan,
  type UsageSummary,
} from "@/lib/usage";

const PAGE_LABEL: Record<string, string> = {
  exams: "學測試題",
  tutor: "教學",
  solver: "解題",
  community: "社群",
  books: "書榜",
  essays: "範文",
  landing: "首頁",
  other: "其他",
};

const SOURCE_LABEL: Record<string, string> = {
  direct: "直接開啟或來源不明",
  unknown: "舊紀錄（未記錄來源）",
  threads: "Threads",
  instagram: "Instagram",
  facebook: "Facebook",
  line: "LINE",
  dcard: "Dcard",
  youtube: "YouTube",
  google: "Google",
  bing: "Bing",
  yahoo: "Yahoo",
  chatgpt: "ChatGPT",
};

const EXAM_LABEL: Record<string, string> = {
  past: "歷屆試題",
  mock: "出版社模擬考",
  practice: "自編練習",
};

function minutes(ms: number) {
  if (ms < 60000) return `${Math.round(ms / 1000)} 秒`;
  return `${(ms / 60000).toFixed(1)} 分`;
}

// Taipei is UTC+8 all year, so a fixed offset keeps every viewer on the same clock.
function taipei(iso: string | undefined) {
  const ms = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(ms)) return null;
  const text = new Date(ms + 8 * 60 * 60 * 1000).toISOString();
  return { day: text.slice(0, 10), time: text.slice(11, 16) };
}

function spanLabel(span: { started_at?: string; last_seen_at: string }, day?: string) {
  const end = taipei(span.last_seen_at);
  const start = taipei(span.started_at) ?? end;
  if (!start || !end) return "";
  const show = (point: { day: string; time: string }) =>
    point.day === (day ?? start.day) ? point.time : `${point.day} ${point.time}`;
  const from = show(start);
  const to = show(end);
  const range = from === to ? from : `${from}–${to}`;
  return day ? range : `${start.day} ${range}`;
}

function dayLabel(day: string, spans: UsageSpan[] | undefined) {
  const times = [...new Set((spans ?? []).map((span) => spanLabel(span, day)).filter(Boolean))];
  return times.length ? `${day} ${times.join("、")}` : day;
}

function visitorLabel(name: string, accountKind: string, userId: number) {
  if (accountKind === "login") return `${name} · 登入`;
  return `訪客 #${userId}`;
}

export default function InternalUsagePage() {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [feedback, setFeedback] = useState<OwnerFeedback[]>([]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const token = key.trim();
    if (!token) {
      setError("請輸入查看碼。");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const [nextSummary, nextFeedback] = await Promise.all([
        fetchUsageSummary(token),
        fetchOwnerFeedback(token),
      ]);
      setSummary(nextSummary);
      setFeedback(nextFeedback);
      window.sessionStorage.setItem("axiom_analytics_key", token);
    } catch (err) {
      setSummary(null);
      setFeedback([]);
      setError(err instanceof Error ? err.message : "讀取失敗");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-4 py-8 text-neutral-900 dark:text-neutral-50">
      <h1 className="text-[22px] font-semibold">使用紀錄</h1>
      <p className="mt-2 text-[14px] leading-6 text-neutral-500">
        這裡只給站主看。時間都是台灣時間。回饋存在網站資料庫，不會寄到信箱。
      </p>
      <form onSubmit={(event) => void onSubmit(event)} className="mt-5 flex gap-2">
        <input
          value={key}
          onChange={(event) => setKey(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-[14px] dark:border-white/10 dark:bg-neutral-900"
          placeholder="查看碼"
          type="password"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-neutral-950 px-4 py-2 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-950"
        >
          {busy ? "讀取中…" : "查看"}
        </button>
      </form>
      {error ? <p className="mt-3 text-[13.5px] text-red-600">{error}</p> : null}

      {summary ? (
        <div className="mt-8 space-y-8">
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="來訪人數" value={String(summary.visitors)} />
            <Stat label="來訪次數" value={String(summary.visits)} />
            <Stat label="訪客" value={String(summary.guest_visitors)} />
            <Stat label="登入" value={String(summary.login_visitors)} />
            <Stat label="回來過的人" value={String(summary.returning_visitors)} />
            <Stat label="統計天數" value={`${summary.days} 天`} />
          </section>

          <section>
            <h2 className="text-[15px] font-semibold">常用頁</h2>
            <p className="mt-1 text-[12.5px] leading-5 text-neutral-500">
              新紀錄只計算畫面開著的時間，超過 5 分鐘沒有操作就暫停計時。
            </p>
            <ul className="mt-3 space-y-2">
              {summary.pages.map((row) => (
                <li key={row.group} className="flex items-center justify-between rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                  <span>{PAGE_LABEL[row.group] || row.group}</span>
                  <span className="tabular-nums text-neutral-500">
                    {row.views} 次 · {minutes(row.duration_ms)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {summary.exam_opens ? (
            <section>
              <h2 className="text-[15px] font-semibold">打開的考卷</h2>
              {summary.exam_opens.total === 0 ? (
                <p className="mt-3 text-[14px] text-neutral-500">還沒有人打開考卷。</p>
              ) : (
                <>
                  <p className="mt-1 text-[12.5px] leading-5 text-neutral-500">
                    {summary.exam_opens.visitors} 人共打開 {summary.exam_opens.total} 次
                    {Object.entries(summary.exam_opens.categories).map(([name, count]) => ` · ${EXAM_LABEL[name] || name} ${count}`)}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {summary.exam_opens.top.map((row) => (
                      <li key={`${row.category}-${row.target}`} className="flex items-center justify-between gap-3 rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                        <span className="min-w-0 break-words">{row.target}</span>
                        <span className="shrink-0 tabular-nums text-neutral-500">
                          {row.count} 次 · {row.visitors} 人
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          ) : null}

          {summary.sources ? (
            <section>
              <h2 className="text-[15px] font-semibold">從哪裡來</h2>
              <ul className="mt-3 space-y-2">
                {summary.sources.map((row) => (
                  <li key={row.source} className="flex items-center justify-between gap-3 rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                    <span className="truncate">{SOURCE_LABEL[row.source] || row.source}</span>
                    <span className="tabular-nums text-neutral-500">{row.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h2 className="text-[15px] font-semibold">從哪一頁離開</h2>
            <ul className="mt-3 space-y-2">
              {summary.exit_pages.map((row) => (
                <li key={row.path} className="flex items-center justify-between rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                  <span className="truncate">{row.path}</span>
                  <span className="tabular-nums text-neutral-500">{row.count}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            <CountCard title="裝置" rows={summary.devices} labels={{ phone: "手機", computer: "電腦" }} />
            <CountCard title="語言" rows={summary.locales} labels={{ "zh-Hant": "中文", en: "英文" }} />
            <CountCard title="外觀" rows={summary.themes} labels={{ dark: "深色", light: "淺色" }} />
          </section>

          <section>
            <h2 className="text-[15px] font-semibold">哪一天回來</h2>
            <ul className="mt-3 space-y-2">
              {summary.return_days.map((row) => (
                <li key={row.user_id} className="rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                  <p>
                    {visitorLabel(row.name, row.account_kind, row.user_id)} · {row.days.length} 天
                  </p>
                  {row.days.map((day) => (
                    <p key={day} className="mt-1 text-[12.5px] tabular-nums text-neutral-500">
                      {dayLabel(day, row.day_times?.[day])}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-[15px] font-semibold">最近來訪</h2>
            <ul className="mt-3 space-y-2">
              {summary.recent.map((row, index) => (
                <li key={`${row.user_id}-${row.last_seen_at}-${index}`} className="rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                  <p>
                    {visitorLabel(row.name, row.account_kind, row.user_id)} · {row.device === "phone" ? "手機" : "電腦"} · {row.locale === "en" ? "英文" : "中文"} · {row.theme === "light" ? "淺色" : "深色"}
                  </p>
                  <p className="mt-1 text-[12.5px] tabular-nums text-neutral-500">{spanLabel(row)}</p>
                  <p className="mt-0.5 text-[12.5px] text-neutral-500">
                    停留 {minutes(row.duration_ms)} · 離開 {row.exit_path}
                    {row.source ? ` · 來源 ${SOURCE_LABEL[row.source] || row.source}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-[15px] font-semibold">全部回饋</h2>
            {feedback.length === 0 ? (
              <p className="mt-3 text-[14px] text-neutral-500">還沒有人送出回饋。</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {feedback.map((row) => (
                  <li key={row.id} className="rounded-xl border border-black/10 px-3 py-2 text-[14px] dark:border-white/10">
                    <p className="text-[12.5px] text-neutral-500">
                      {row.kind} · {visitorLabel(row.name, row.account_kind, row.user_id)}
                      {row.created_at ? ` · ${spanLabel({ last_seen_at: row.created_at })}` : ""}
                      {row.page ? ` · ${row.page}` : ""}
                      {row.contact ? ` · ${row.contact}` : ""}
                    </p>
                    <p className="mt-1 leading-6">{row.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-black/10 px-3 py-3 dark:border-white/10">
      <p className="text-[12px] text-neutral-500">{label}</p>
      <p className="mt-1 text-[20px] font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function CountCard({
  title,
  rows,
  labels,
}: {
  title: string;
  rows: Record<string, number>;
  labels: Record<string, string>;
}) {
  const entries = Object.entries(rows);
  return (
    <div className="rounded-xl border border-black/10 px-3 py-3 dark:border-white/10">
      <p className="text-[12px] text-neutral-500">{title}</p>
      {entries.length === 0 ? (
        <p className="mt-2 text-[14px] text-neutral-500">尚無資料</p>
      ) : (
        <ul className="mt-2 space-y-1 text-[14px]">
          {entries.map(([key, count]) => (
            <li key={key} className="flex justify-between">
              <span>{labels[key] || key}</span>
              <span className="tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

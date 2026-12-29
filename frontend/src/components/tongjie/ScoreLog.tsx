"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ClipboardList, Trash2 } from "lucide-react";
import { Button, CARD, EmptyState, FIELD, LINE } from "@/components/tongjie/ui";
import { cn } from "@/lib/utils";

const SUBJECTS = ["國", "英", "數A", "數B", "社", "自"] as const;
type Entry = { id: string; name: string; date: string; scores: Record<string, number> };
const KEY = "tongjie-scores-v1";

function todayTaipei() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(new Date());
}

function load(): Entry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Entry[]) : [];
  } catch {
    return [];
  }
}

function total(entry: Entry) {
  return Object.values(entry.scores).reduce((sum, value) => sum + value, 0);
}

export function ScoreLog() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const gradId = useId().replace(/:/g, "");

  useEffect(() => {
    setEntries(load());
    setDate(todayTaipei());
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(entries));
  }, [entries, ready]);

  const sorted = useMemo(() => [...entries].sort((a, b) => a.date.localeCompare(b.date)), [entries]);
  const best = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of entries) for (const [k, v] of Object.entries(entry.scores)) map[k] = Math.max(map[k] ?? 0, v);
    return map;
  }, [entries]);

  const submit = () => {
    const scores: Record<string, number> = {};
    for (const subject of SUBJECTS) {
      const value = Number(values[subject]);
      if (values[subject] !== undefined && values[subject] !== "" && value >= 0 && value <= 15) scores[subject] = Math.round(value);
    }
    if (!name.trim() || Object.keys(scores).length === 0) return;
    setEntries((prev) => [...prev, { id: `${Date.now()}`, name: name.trim(), date: date || todayTaipei(), scores }]);
    setName("");
    setDate(todayTaipei());
    setValues({});
  };

  const points = sorted.map((entry) => total(entry) / Math.max(1, Object.keys(entry.scores).length));
  const width = 320;
  const height = 80;
  const coords = points.map((value, index) => {
    const x = points.length === 1 ? width / 2 : (index / (points.length - 1)) * width;
    const y = height - (value / 15) * height;
    return [x, y] as const;
  });
  const path = coords.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = coords.length ? `${path} L${coords[coords.length - 1][0].toFixed(1)},${height} L${coords[0][0].toFixed(1)},${height} Z` : "";
  const latest = points[points.length - 1];

  return (
    <div className="px-4 py-4">
      <p className="text-[13px] leading-6 text-neutral-500">
        記錄每次模考的級分（0–15）。資料只存在這支手機或這台電腦的瀏覽器裡。
      </p>

      <div className={cn(CARD, "mt-3 p-4")}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="這次是哪一份？例如 115 南一全模"
          className={FIELD}
        />
        <label className="mt-3 block text-[12.5px] text-neutral-500">
          考試日期
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={cn(FIELD, "mt-1.5")}
          />
        </label>
        <div className="mt-3 grid grid-cols-6 gap-2">
          {SUBJECTS.map((subject) => (
            <label key={subject} className="text-center text-[12px] font-medium text-neutral-500">
              {subject}
              <input
                inputMode="numeric"
                value={values[subject] ?? ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [subject]: e.target.value.replace(/\D/g, "").slice(0, 2) }))}
                className="mt-1.5 w-full rounded-xl bg-neutral-100 py-2.5 text-center font-mono text-[16px] tabular-nums text-neutral-950 outline-none ring-1 ring-inset ring-transparent transition focus:bg-white focus:ring-blue-500/50 dark:bg-white/[0.06] dark:text-white dark:focus:bg-white/[0.03]"
              />
            </label>
          ))}
        </div>
        <Button variant="accent" size="md" onClick={submit} className="mt-4 w-full">
          記下來
        </Button>
      </div>

      {sorted.length >= 2 ? (
        <div className={cn(CARD, "mt-4 p-4")}>
          <div className="flex items-baseline justify-between">
            <p className="text-[12.5px] font-medium text-neutral-500">平均級分走勢</p>
            <p className="font-mono text-[20px] font-semibold tabular-nums">
              {latest.toFixed(1)}
              <span className="ml-1 font-sans text-[12px] font-normal text-neutral-400">最近一次</span>
            </p>
          </div>
          <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-[84px] w-full overflow-visible">
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((r) => (
              <line key={r} x1="0" x2={width} y1={height * r} y2={height * r} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />
            ))}
            <path d={area} fill={`url(#${gradId})`} />
            <path d={path} fill="none" stroke="#2563eb" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {coords.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3" fill="#2563eb" stroke="white" strokeWidth="1.5" className="dark:stroke-[#0c0f13]" />
            ))}
          </svg>
        </div>
      ) : null}

      {Object.keys(best).length ? (
        <div className={cn(CARD, "mt-4 p-4")}>
          <p className="text-[12.5px] font-medium text-neutral-500">各科最高</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SUBJECTS.filter((subject) => best[subject] !== undefined).map((subject) => (
              <span key={subject} className="inline-flex items-baseline gap-1.5 rounded-xl bg-neutral-100 px-3 py-1.5 dark:bg-white/[0.06]">
                <span className="text-[12px] text-neutral-500">{subject}</span>
                <span className="font-mono text-[16px] font-semibold tabular-nums">{best[subject]}</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <ul className="mt-4 space-y-2.5">
        {[...sorted].reverse().map((entry) => (
          <li key={entry.id} className={cn(CARD, "flex items-start gap-2 px-4 py-3.5")}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold leading-6">{entry.name}</p>
              <p className="text-[12.5px] tabular-nums text-neutral-500">
                {entry.date} · 合計 {total(entry)}
              </p>
              <div className={cn("mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t pt-2.5 text-[13px]", LINE)}>
                {SUBJECTS.filter((subject) => entry.scores[subject] !== undefined).map((subject) => (
                  <span key={subject} className="tabular-nums">
                    <span className="text-neutral-500">{subject}</span> <span className="font-semibold">{entry.scores[subject]}</span>
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              aria-label="刪除"
              onClick={() => setEntries((prev) => prev.filter((item) => item.id !== entry.id))}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-400 transition duration-150 hover:bg-rose-50 hover:text-rose-600 active:scale-90 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      {ready && entries.length === 0 ? (
        <EmptyState icon={ClipboardList} title="還沒有紀錄" hint="考完一份模擬卷，把各科級分記在上面，之後看得到走勢。" />
      ) : null}
    </div>
  );
}

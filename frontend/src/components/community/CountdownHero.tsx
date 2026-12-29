import type { ExamSnapshot } from "@/lib/community";
import { daysLabel, formatDay } from "@/lib/community";

export function CountdownHero({ exam }: { exam: ExamSnapshot }) {
  const headline =
    exam.phase === "during"
      ? "考試進行中"
      : exam.phase === "after"
        ? "這一屆已結束"
        : String(exam.days_left);

  return (
    <section className="panel-hero p-6 sm:p-8">
      <p className="text-xs tracking-wide text-white/60">{exam.label}</p>
      <div className="mt-3 flex items-end gap-3">
        <p className="font-display text-6xl leading-none tracking-tight sm:text-7xl">{headline}</p>
        {exam.phase === "before" ? <p className="pb-1 text-lg text-white/80">天</p> : null}
      </div>
      <p className="mt-3 text-sm text-white/70">
        {formatDay(exam.start)}（五）到 {formatDay(exam.end)}（日）
        {exam.phase === "before" ? "，從數學 A 開始" : ""}
      </p>
      <a
        href={exam.source_url}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-block text-xs text-accent-200 underline-offset-2 hover:underline"
      >
        {exam.source}
      </a>
    </section>
  );
}

export function SessionBoard({ exam }: { exam: ExamSnapshot }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {exam.sessions.map((day) => (
        <article key={day.date} className="panel p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl tracking-tight text-ink-950 dark:text-ink-50">
              {formatDay(day.date)}
              <span className="ml-1 text-base text-ink-400">週{day.weekday}</span>
            </h2>
            <span className="text-xs text-ink-400">{daysLabel(day.days_left)}</span>
          </div>
          <ul className="mt-3 space-y-2">
            {day.items.map((item) => (
              <li key={item.name} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-ink-950 dark:text-ink-50">{item.name}</span>
                <span className="shrink-0 text-ink-400">
                  {item.start}–{item.end}
                  <span className="ml-1">{item.minutes} 分</span>
                </span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

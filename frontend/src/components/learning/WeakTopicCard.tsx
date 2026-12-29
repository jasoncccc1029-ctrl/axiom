import Link from "next/link";

export function WeakTopicCard({
  subject,
  topic,
  mastery,
  errors,
  href,
}: {
  subject: string;
  topic: string;
  mastery: number;
  errors: number;
  href?: string;
}) {
  const practiceHref =
    href ??
    `/tutor?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}`;
  const pct = Math.round(mastery * 100);

  return (
    <article className="glass-card p-5">
      <p className="text-[12px] text-ink-400">{subject}</p>
      <p className="mt-2 text-lg font-semibold tracking-tight text-ink-900 dark:text-ink-50">
        {topic}
      </p>
      <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
        <div
          className="h-full origin-left rounded-full bg-accent-500 transition-transform duration-500"
          style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, mastery))})` }}
        />
      </div>
      <p className="mt-2.5 text-xs text-ink-500">
        掌握度 {pct}%
        {errors > 0 ? `，連續錯誤 ${errors}` : ""}
      </p>
      <Link
        href={practiceHref}
        className="mt-3.5 inline-flex text-sm font-medium text-accent-700 transition hover:text-ink-950 dark:text-accent-300 dark:hover:text-white"
      >
        去教學練習
      </Link>
    </article>
  );
}

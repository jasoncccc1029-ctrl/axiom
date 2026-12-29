import Link from "next/link";

export function RecommendationCard({
  subject,
  topic,
  reason,
  action,
  why,
  concept,
}: {
  subject: string;
  topic: string;
  reason: string;
  action: string;
  why?: string;
  sequence?: string[];
  evidence?: Record<string, unknown>;
  recommended_difficulty?: string;
  concept?: string | null;
  strategy?: string | null;
  difficulty?: number | null;
  priority_label?: string;
}) {
  const line = (action || why || reason || "").trim();
  const practiceHref = `/tutor?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}${
    concept ? `&concept=${encodeURIComponent(concept)}` : ""
  }`;

  return (
    <Link
      href={practiceHref}
      className="group glass-card flex items-center justify-between gap-3 px-4 py-3.5 hover:border-white/50 dark:hover:border-white/24"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink-950 dark:text-ink-50">{topic}</p>
        <p className="mt-0.5 truncate text-xs text-ink-500">
          {[subject, concept].filter(Boolean).join(" · ")}
          {line ? ` · ${line}` : ""}
        </p>
      </div>
      <span className="shrink-0 text-xs font-medium text-accent-600 opacity-80 transition group-hover:opacity-100 dark:text-accent-300">
        練習
      </span>
    </Link>
  );
}

export function LearningProgress({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail?: string;
}) {
  const percent = Math.max(0, Math.min(100, value * 100));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium tracking-tight text-ink-800 dark:text-ink-100">{label}</span>
        <span className="shrink-0 text-ink-500 dark:text-ink-400">
          {Math.round(percent)}%{detail ? `，${detail}` : ""}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
        <div
          className="h-full origin-left rounded-full bg-accent-500 transition-transform duration-500"
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      </div>
    </div>
  );
}

export function TrendChart({
  points,
}: {
  points: { label: string; value: number }[];
}) {
  if (points.length === 0) return null;
  const width = 320;
  const height = 88;
  const pad = 8;
  const values = points.map((p) => Math.max(0, Math.min(1, p.value)));
  const step = points.length === 1 ? 0 : (width - pad * 2) / (points.length - 1);
  const coords = values.map((value, i) => {
    const x = pad + i * step;
    const y = height - pad - value * (height - pad * 2);
    return `${x},${y}`;
  });
  const last = points[points.length - 1];

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full" role="img" aria-label="學習趨勢">
        <polyline
          fill="none"
          stroke="currentColor"
          className="text-accent-500"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={coords.join(" ")}
        />
        {values.map((value, i) => {
          const x = pad + i * step;
          const y = height - pad - value * (height - pad * 2);
          return <circle key={points[i].label} cx={x} cy={y} r="2.4" className="fill-accent-500" />;
        })}
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] text-ink-400">
        <span>{points[0]?.label}</span>
        <span className="tabular-nums text-ink-600 dark:text-ink-300">
          最近 {Math.round((last?.value ?? 0) * 100)}%
        </span>
        <span>{last?.label}</span>
      </div>
    </div>
  );
}

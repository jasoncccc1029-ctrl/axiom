export function Avatar({
  name,
  hue = 220,
  size = 40,
  className = "",
}: {
  name: string;
  hue?: number;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${className}`}
      style={{
        width: size,
        height: size,
        background: `hsl(${hue} 42% 46%)`,
        fontSize: Math.max(12, size * 0.38),
      }}
      aria-hidden
    >
      {(name || "?").slice(0, 1)}
    </span>
  );
}

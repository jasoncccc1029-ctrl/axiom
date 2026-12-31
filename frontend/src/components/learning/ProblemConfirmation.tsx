"use client";

export function ProblemConfirmation({
  value,
  onChange,
  confirmed,
  onConfirm,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  confirmed: boolean;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  return (
    <section className="rounded-xl border border-ink-200 bg-white p-3 dark:border-white/10 dark:bg-ink-900">
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={confirmed || disabled}
        rows={3}
        placeholder="題目"
        className="w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 caret-ink-900 outline-none placeholder:text-ink-400 focus:ring-2 focus:ring-accent-400/30 dark:border-white/10 dark:bg-ink-950 dark:text-ink-50 dark:caret-ink-50 dark:placeholder:text-ink-500"
      />
      <button
        type="button"
        onClick={onConfirm}
        disabled={disabled || confirmed || !value.trim()}
        className="mt-2 rounded-lg bg-ink-950 px-3 py-2 text-xs text-white disabled:opacity-50"
      >
        {confirmed ? "已確認" : "確認"}
      </button>
    </section>
  );
}

import Link from "next/link";
import { cn } from "@/lib/utils";

export type KnowledgeNode = {
  subject: string;
  topic: string;
  mastery: number;
  attempts?: number;
};

function masteryTone(mastery: number) {
  if (mastery < 0.4) {
    return "border-rose-300/70 bg-rose-50 text-rose-950 dark:border-rose-400/25 dark:bg-rose-950/40 dark:text-rose-100";
  }
  if (mastery < 0.6) {
    return "border-amber-300/70 bg-amber-50 text-amber-950 dark:border-amber-400/25 dark:bg-amber-950/35 dark:text-amber-100";
  }
  if (mastery < 0.8) {
    return "border-accent-300/70 bg-accent-50 text-accent-950 dark:border-accent-400/25 dark:bg-accent-950/40 dark:text-accent-100";
  }
  return "border-emerald-300/70 bg-emerald-50 text-emerald-950 dark:border-emerald-400/25 dark:bg-emerald-950/35 dark:text-emerald-100";
}

export function KnowledgeMap({ items }: { items: KnowledgeNode[] }) {
  const grouped = items.reduce<Record<string, KnowledgeNode[]>>((acc, item) => {
    (acc[item.subject] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3 text-[11px] text-ink-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400" /> 待加強
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> 不穩
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent-400" /> 掌握中
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> 穩固
        </span>
      </div>
      {Object.entries(grouped).map(([subject, nodes]) => (
        <div key={subject}>
          <p className="eyebrow mb-2">{subject}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {nodes.map((node) => (
              <Link
                key={`${node.subject}-${node.topic}`}
                href={`/tutor?subject=${encodeURIComponent(node.subject)}&topic=${encodeURIComponent(node.topic)}`}
                className={cn(
                  "hover-lift rounded-card border px-3 py-3 transition duration-150",
                  masteryTone(node.mastery)
                )}
              >
                <p className="truncate text-[13px] font-medium tracking-tight">{node.topic}</p>
                <p className="mt-1 text-[11px] tabular-nums opacity-70">
                  {Math.round(node.mastery * 100)}%
                  {typeof node.attempts === "number" ? ` · ${node.attempts} 次` : ""}
                </p>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

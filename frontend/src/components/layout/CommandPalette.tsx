"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Brain,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  apiGet,
  listConversations,
  type ConversationSummary,
  type ProgressData,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type CommandItem = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  href: string;
  icon?: typeof Search;
};

const PAGES: CommandItem[] = [
  { id: "home", group: "頁面", label: "總覽", hint: "Learning Overview", href: "/home", icon: LayoutDashboard },
  { id: "tutor", group: "頁面", label: "AI Tutor", hint: "教學", href: "/tutor", icon: Sparkles },
  { id: "solver", group: "頁面", label: "解題", href: "/solver", icon: Brain },
  { id: "materials", group: "頁面", label: "教材", href: "/materials", icon: BookOpen },
  { id: "progress", group: "頁面", label: "學習分析", href: "/progress", icon: TrendingUp },
  { id: "evaluation", group: "頁面", label: "試驗", href: "/evaluation", icon: ClipboardCheck },
  { id: "tongjie", group: "頁面", label: "Axiom community", href: "/tongjie", icon: GraduationCap },
];

export const COMMAND_EVENT = "axiom:command";

export function openCommandPalette() {
  window.dispatchEvent(new Event(COMMAND_EVENT));
}

export function CommandPalette() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [topics, setTopics] = useState<ProgressData["topic_mastery"]>([]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") close();
    }
    function onOpen() {
      setOpen(true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener(COMMAND_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(COMMAND_EVENT, onOpen);
    };
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    void Promise.all([
      listConversations(20).catch(() => [] as ConversationSummary[]),
      apiGet<ProgressData>("/api/progress").catch(() => null),
    ]).then(([conv, progress]) => {
      setConversations(conv);
      setTopics(progress?.topic_mastery ?? []);
    });
    return () => window.clearTimeout(t);
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = PAGES.filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.hint?.toLowerCase().includes(q)
    );
    const records: CommandItem[] = conversations
      .filter((item) => !q || item.title.toLowerCase().includes(q))
      .slice(0, 6)
      .map((item) => ({
        id: `conv-${item.id}`,
        group: "學習紀錄",
        label: item.title || `對話 ${item.id}`,
        hint: `${item.message_count} 則`,
        href: `/tutor?conversation=${item.id}`,
      }));
    const knowledge: CommandItem[] = topics
      .filter(
        (item) =>
          !q ||
          item.topic.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q)
      )
      .slice(0, 8)
      .map((item) => ({
        id: `topic-${item.subject}-${item.topic}`,
        group: "知識點",
        label: item.topic,
        hint: `${item.subject} · ${Math.round(item.mastery * 100)}%`,
        href: `/tutor?subject=${encodeURIComponent(item.subject)}&topic=${encodeURIComponent(item.topic)}`,
      }));
    return [...pages, ...records, ...knowledge];
  }, [conversations, query, topics]);

  useEffect(() => {
    setActive(0);
  }, [query, open]);

  function go(item: CommandItem) {
    close();
    router.push(item.href);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        className="absolute inset-0 bg-ink-950/40 backdrop-blur-md"
        aria-label="關閉指令列"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="指令列"
        className="glass-modal relative z-10 w-full max-w-xl overflow-hidden rounded-modal animate-modalIn"
      >
        <div className="flex items-center gap-2 border-b border-ink-200/70 px-3 dark:border-white/[0.08]">
          <Search className="h-4 w-4 text-ink-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && items[active]) {
                e.preventDefault();
                go(items[active]);
              }
            }}
            placeholder="搜尋頁面、學習紀錄、知識點"
            className="h-12 w-full bg-transparent text-sm text-ink-950 outline-none placeholder:text-ink-400 dark:text-ink-50"
          />
          <kbd className="hidden rounded-md border border-ink-200 px-1.5 py-0.5 font-mono text-[10px] text-ink-400 sm:inline dark:border-white/10">
            ESC
          </kbd>
        </div>
        <div className="scroll-soft max-h-[52vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-400">沒有符合的結果</p>
          ) : (
            items.map((item, index) => {
              const Icon = item.icon ?? Search;
              const showGroup = index === 0 || items[index - 1]?.group !== item.group;
              return (
                <div key={item.id}>
                  {showGroup ? (
                    <p className="px-2 pb-1 pt-2 text-[11px] text-ink-400">
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(item)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-btn px-2.5 py-2 text-left text-sm",
                      index === active
                        ? "bg-ink-100 text-ink-950 dark:bg-white/[0.08] dark:text-white"
                        : "text-ink-600 dark:text-ink-300"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-70" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.hint ? (
                      <span className="shrink-0 text-[11px] text-ink-400">{item.hint}</span>
                    ) : null}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

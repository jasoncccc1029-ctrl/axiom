"use client";

import { MessageSquarePlus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/lib/api";

export function ConversationList({
  items,
  activeId,
  open,
  onClose,
  onSelect,
  onNew,
  onDelete,
  loading,
}: {
  items: ConversationSummary[];
  activeId: number | null;
  open: boolean;
  onClose: () => void;
  onSelect: (id: number) => void;
  onNew: () => void;
  onDelete: (id: number) => void;
  loading?: boolean;
}) {
  return (
    <>
      {open ? (
        <button
          type="button"
          className="absolute inset-0 z-20 bg-ink-950/30 backdrop-blur-[1px] md:hidden"
          aria-label="關閉對話列表"
          onClick={onClose}
        />
      ) : null}
      <aside
        className={cn(
          "z-30 flex w-[min(18rem,88vw)] flex-col rounded-none border-y-0 border-l-0 bg-[var(--surface)]",
          "absolute inset-y-0 left-0 transition-transform duration-200 md:relative md:z-0 md:w-56 md:translate-x-0 md:shadow-none",
          open ? "translate-x-0" : "-translate-x-full md:hidden"
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-ink-100 px-3 py-2.5 dark:border-ink-800">
          <p className="text-xs font-medium text-ink-400">最近對話</p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onNew}
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-ink-50"
              title="新對話"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 md:hidden dark:hover:bg-ink-800"
              title="關閉"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="scroll-soft min-h-0 flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="space-y-2 px-1 py-2">
              <div className="skeleton h-10 w-full" />
              <div className="skeleton h-10 w-[82%]" />
              <div className="skeleton h-10 w-[70%]" />
            </div>
          ) : null}
          {!loading && items.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-relaxed text-ink-400">
              還沒有儲存的對話。送出訊息後會出現在這裡，可分開多個主題。
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {items.map((item) => {
              const active = activeId === item.id;
              return (
                <li key={item.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      "w-full rounded-xl px-2.5 py-2 pr-8 text-left text-sm transition",
                      active
                        ? "bg-accent-50 text-accent-950 dark:bg-accent-400/15 dark:text-accent-50"
                        : "text-ink-700 hover:bg-white/80 dark:text-ink-200 dark:hover:bg-ink-900"
                    )}
                    title={item.title}
                  >
                    <span className="line-clamp-2 leading-snug">{item.title}</span>
                    <span
                      className={cn(
                        "mt-0.5 block text-[10px]",
                        active ? "text-accent-800/70 dark:text-accent-200/70" : "text-ink-400"
                      )}
                    >
                      {item.message_count} 則
                      {item.updated_at
                        ? ` · ${new Date(item.updated_at).toLocaleDateString()}`
                        : ""}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (
                        typeof window !== "undefined" &&
                        !window.confirm("確定刪除這段對話？此操作無法復原。")
                      ) {
                        return;
                      }
                      onDelete(item.id);
                    }}
                    className={cn(
                      // Always visible on touch; fade in on hover for desktop
                      "absolute right-1.5 top-2 rounded-md p-1.5 transition",
                      "opacity-70 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100",
                      active
                        ? "text-accent-800 hover:bg-accent-100 dark:text-accent-100 dark:hover:bg-accent-400/20"
                        : "text-ink-400 hover:bg-ink-100 hover:text-red-600 dark:hover:bg-ink-800"
                    )}
                    title="刪除對話"
                    aria-label={`刪除對話：${item.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </>
  );
}

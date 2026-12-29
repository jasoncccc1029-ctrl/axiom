"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowUp, BookOpen, Compass, House } from "lucide-react";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function findScrollParent(node: HTMLElement | null) {
  let parent = node?.parentElement ?? null;
  while (parent && parent !== document.body) {
    const overflowY = getComputedStyle(parent).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") return parent;
    parent = parent.parentElement;
  }
  return null;
}

export function CommunityBrand({ className }: { className?: string }) {
  const { t } = useI18n();
  const actions = [
    { href: "/tongjie/search", label: t("nav.explore"), icon: Compass },
    { href: "/tongjie/books", label: t("nav.books"), icon: BookOpen },
    { href: "/", label: t("community.backToAxiom"), icon: House },
  ];
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function scrollToTop() {
    const scroller = findScrollParent(rootRef.current);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={cn("relative md:hidden", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("community.menu")}
        onClick={() => setOpen((value) => !value)}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        className={cn(
          "community-brand group flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2.5 text-left outline-none",
          "transition duration-200 ease-out",
          "hover:bg-neutral-100/90 focus-visible:bg-neutral-100/90 focus-visible:ring-2 focus-visible:ring-neutral-950/15",
          "dark:hover:bg-white/[0.07] dark:focus-visible:bg-white/[0.07] dark:focus-visible:ring-white/20",
          open && "bg-neutral-100 dark:bg-white/[0.08]",
          pressed ? "scale-[0.97]" : "hover:-translate-y-px"
        )}
      >
        <span className="community-brand-mark relative overflow-hidden rounded-[7px] shadow-[0_1px_0_rgba(255,255,255,0.35)] transition duration-200 group-hover:scale-[1.04] group-hover:shadow-[0_6px_16px_rgba(9,11,16,0.18)]">
          <AxiomMark size={26} />
        </span>
        <span className="min-w-0 leading-none">
          <span className="flex items-baseline gap-1.5">
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">Axiom</span>
            <span className="text-[13px] font-medium tracking-[-0.01em] text-neutral-500 transition group-hover:text-neutral-800 dark:text-neutral-400 dark:group-hover:text-neutral-200">
              community
            </span>
          </span>
        </span>
        <span className="rounded-full bg-neutral-950 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white dark:bg-white dark:text-neutral-950">
          116
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Axiom community"
          className="community-brand-menu absolute left-0 top-[calc(100%+8px)] z-30 w-[196px] overflow-hidden rounded-2xl border border-black/[0.08] bg-white/95 p-1.5 shadow-[0_16px_40px_rgba(9,11,16,0.14)] backdrop-blur-[18px] dark:border-white/[0.1] dark:bg-[#12151b]/95"
        >
          <button
            type="button"
            role="menuitem"
            onClick={scrollToTop}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] text-neutral-800 transition hover:bg-neutral-100 active:scale-[0.98] dark:text-neutral-100 dark:hover:bg-white/[0.06]"
          >
            <ArrowUp className="h-4 w-4 text-neutral-500" strokeWidth={1.8} />
            {t("community.backToTop")}
          </button>
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] text-neutral-800 transition hover:bg-neutral-100 active:scale-[0.98] dark:text-neutral-100 dark:hover:bg-white/[0.06]"
              >
                <Icon className="h-4 w-4 text-neutral-500" strokeWidth={1.8} />
                {item.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

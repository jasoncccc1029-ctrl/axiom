"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronUp, Moon, Sun } from "lucide-react";
import { AxiomMark } from "@/components/brand/AxiomMark";
import { AxiomLoader } from "@/components/ui/AxiomLoader";
import { useTongjieChrome } from "@/components/tongjie/chrome";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
 * Axiom Community design tokens
 *  - Type: title 19–20 / body 15 / secondary 13 / meta 12
 *  - Radius: cards 16, pills full
 *  - Color: white + neutral gray, blue as the interaction color
 * ------------------------------------------------------------------------- */

export const LINE = "border-black/[0.08] dark:border-white/[0.1]";
export const ROW_HOVER = "transition-colors duration-150 hover:bg-neutral-50 dark:hover:bg-white/[0.03]";
export const GLASS = "isolate bg-white/95 backdrop-blur-[18px] dark:bg-[#0b0d10]/95";
export const FIELD =
  "w-full rounded-field bg-neutral-100 px-4 py-2.5 text-[15px] leading-6 text-neutral-900 outline-none ring-1 ring-inset ring-transparent transition duration-150 placeholder:text-neutral-400 focus:bg-white focus:ring-accent-400/50 dark:bg-white/[0.06] dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:bg-white/[0.03]";
export const FIELD_BOX =
  "w-full rounded-field bg-neutral-100 px-3.5 py-2.5 text-[14px] leading-6 text-neutral-900 outline-none ring-1 ring-inset ring-transparent transition duration-150 placeholder:text-neutral-400 focus:bg-white focus:ring-accent-400/50 dark:bg-white/[0.06] dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:bg-white/[0.03]";
export const CARD =
  "rounded-2xl border bg-white dark:bg-white/[0.03] " + LINE;

type Variant = "primary" | "accent" | "soft" | "ghost";
type Size = "sm" | "md" | "lg";

const BTN_BASE =
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-btn font-semibold transition duration-150 active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40";
const BTN_VARIANT: Record<Variant, string> = {
  primary:
    "bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200",
  accent:
    "bg-accent-600 text-white hover:bg-accent-700 dark:bg-accent-500 dark:hover:bg-accent-400",
  soft: "bg-neutral-100 text-neutral-800 hover:bg-neutral-200/80 dark:bg-white/[0.07] dark:text-neutral-100 dark:hover:bg-white/[0.12]",
  ghost: "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-white/[0.07] dark:hover:text-white",
};
const BTN_SIZE: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[13px]",
  md: "h-10 px-5 text-[14px]",
  lg: "h-11 px-6 text-[15px]",
};

export function btn(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], extra);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={btn(variant, size, className)} {...props} />;
}

export function Chip({
  active = false,
  tone = "ink",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; tone?: "ink" | "accent" }) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 select-none items-center rounded-btn px-3.5 text-[13px] font-medium transition duration-150 active:translate-y-px",
        active
          ? tone === "accent"
            ? "bg-accent-600 text-white dark:bg-accent-500"
            : "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
          : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/80 hover:text-neutral-900 dark:bg-white/[0.06] dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white",
        className
      )}
      {...props}
    />
  );
}

export function Tag({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "accent" | "warm" | "rose";
  className?: string;
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-neutral-100 text-neutral-600 dark:bg-white/[0.07] dark:text-neutral-400",
    accent: "bg-accent-500/10 text-accent-700 dark:bg-accent-400/10 dark:text-accent-300",
    warm: "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
    rose: "bg-rose-500/10 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  } as const;
  return (
    <span className={cn("inline-flex h-[22px] items-center rounded-full px-2 text-[12px] font-medium leading-none", tones[tone], className)}>
      {children}
    </span>
  );
}

export function ChipRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("tj-noscroll tj-fadex flex gap-2 overflow-x-auto px-4 py-2.5", className)}>{children}</div>;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  scroll = false,
  compact = false,
  className,
}: {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  scroll?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex", scroll && "tj-noscroll overflow-x-auto", className)}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id || "all"}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative whitespace-nowrap transition-colors duration-150 active:bg-neutral-100/70 dark:active:bg-white/[0.05]",
              compact ? "py-2 text-[13.5px]" : "py-2.5 text-[14.5px]",
              scroll ? "shrink-0 px-4" : "min-w-0 flex-1 px-1",
              active ? "font-semibold text-neutral-950 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
            )}
          >
            {item.label}
            <span
              aria-hidden
              className={cn(
                "absolute bottom-0 left-1/2 h-[2px] -translate-x-1/2 rounded-full bg-neutral-950 transition-[width,opacity] duration-200 dark:bg-white",
                active ? "w-8 opacity-100" : "w-0 opacity-0"
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

function findScrollParent(node: HTMLElement | null) {
  let parent = node?.parentElement ?? null;
  while (parent && parent !== document.body) {
    const overflowY = getComputedStyle(parent).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") return parent;
    parent = parent.parentElement;
  }
  return null;
}

export function StickyHeader({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const header = ref.current;
    const scroller = findScrollParent(header);
    if (!scroller) return;
    let last = scroller.scrollTop;
    const onScroll = () => {
      const y = scroller.scrollTop;
      if (y < 20) setHidden(false);
      else if (y > last + 8) setHidden(true);
      else if (y < last - 8) setHidden(false);
      last = y;
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      ref={ref}
      className={cn(
        "sticky top-0 z-20 border-b transition-transform duration-200",
        hidden && "pointer-events-none",
        className
      )}
      style={{ transform: hidden ? "translateY(-100%)" : "translateY(0)" }}
    >
      {children}
    </header>
  );
}

export function HeaderCollapseButton() {
  const { headerCollapsed, toggleHeader } = useTongjieChrome();
  const { t } = useI18n();
  const Icon = headerCollapsed ? ChevronDown : ChevronUp;
  return (
    <button
      type="button"
      onClick={toggleHeader}
      aria-expanded={!headerCollapsed}
      aria-label={headerCollapsed ? t("community.headerExpand") : t("community.headerCollapse")}
      title={headerCollapsed ? t("common.expand") : t("common.collapse")}
      className="flex h-9 items-center justify-center gap-1 rounded-full px-2 text-[12.5px] text-neutral-600 transition duration-150 hover:bg-neutral-100 active:scale-90 dark:text-neutral-300 dark:hover:bg-white/[0.07]"
    >
      <Icon className="h-4 w-4" strokeWidth={1.75} />
      <span className="sr-only">{headerCollapsed ? t("common.expand") : t("common.collapse")}</span>
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  back,
  right,
  children,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string | (() => void);
  right?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { headerCollapsed, toggleHeader } = useTongjieChrome();
  const { t } = useI18n();
  const backCls =
    "-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-600 transition duration-150 hover:bg-neutral-100 active:scale-90 dark:text-neutral-300 dark:hover:bg-white/[0.07]";
  return (
    <StickyHeader className={cn(LINE, GLASS, className)}>
      <div className={cn("flex items-center gap-2 px-4", headerCollapsed ? "py-2.5" : "pb-3 pt-3.5")}>
        {typeof back === "string" ? (
          <Link href={back} aria-label={t("common.back")} className={backCls}>
            <ChevronLeft className="h-5 w-5" />
          </Link>
        ) : back ? (
          <button type="button" onClick={back} aria-label={t("common.back")} className={backCls}>
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-semibold leading-6 tracking-tight">{title}</h1>
          {!headerCollapsed && subtitle ? <p className="mt-0.5 text-[13px] leading-5 text-neutral-500">{subtitle}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {right}
          <HeaderCollapseButton />
          <Link
            href="/"
            aria-label={t("nav.axiomHome")}
            title={t("nav.axiomHome")}
            className="flex h-9 w-9 items-center justify-center rounded-full transition duration-150 hover:bg-neutral-100 active:scale-90 dark:hover:bg-white/[0.07] md:hidden"
          >
            <AxiomMark size={22} />
          </Link>
        </div>
      </div>
      {!headerCollapsed ? children : null}
      {headerCollapsed && children ? (
        <button
          type="button"
          onClick={toggleHeader}
          className="px-4 pb-2 text-left text-[12.5px] text-neutral-500 transition hover:text-neutral-800 dark:hover:text-neutral-200"
        >
          {t("common.filter")}
        </button>
      ) : null}
    </StickyHeader>
  );
}

export function SectionLabel({ children, right, className }: { children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between px-4 pb-2 pt-5", className)}>
      <h2 className="text-[13px] font-semibold text-neutral-500">{children}</h2>
      {right}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 dark:bg-white/[0.06] dark:text-neutral-300">
        <Icon className="h-5 w-5" strokeWidth={1.6} />
      </span>
      <p className="mt-4 text-[15px] font-semibold">{title}</p>
      {hint ? <p className="mt-1 max-w-[19rem] text-[13.5px] leading-6 text-neutral-500">{hint}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function PostSkeleton({ count = 4 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="flex justify-center px-5 py-8">
        <AxiomLoader label={t("common.loadingFeed")} />
      </div>
      <div aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className={cn("flex gap-3.5 border-b px-5 py-4 md:px-6", LINE)}>
            <div className="tj-skel h-[42px] w-[42px] shrink-0 rounded-full" />
            <div className="flex-1 space-y-2.5 pt-0.5">
              <div className="tj-skel h-3.5 w-28" />
              <div className="tj-skel h-3 w-44" />
              <div className="tj-skel h-3.5 w-full" />
              <div className="tj-skel h-3.5 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlockSkeleton({ count = 4, className = "h-20" }: { count?: number; className?: string }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3 px-4 py-4">
      <div className="flex justify-center py-4">
        <AxiomLoader label={t("common.loading")} />
      </div>
      <div aria-hidden className="space-y-3">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className={cn("tj-skel rounded-2xl", className)} />
        ))}
      </div>
    </div>
  );
}

export function ThemeIconButton({ className }: { className?: string }) {
  const { resolved, toggle } = useTheme();
  const { t } = useI18n();
  const Icon = resolved === "dark" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("theme.toggle")}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition duration-150 hover:bg-neutral-100 active:scale-90 dark:text-neutral-300 dark:hover:bg-white/[0.07]",
        className
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.75} />
    </button>
  );
}

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return <AxiomMark size={32} className={className} />;
}

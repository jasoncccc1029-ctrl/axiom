"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getAiUsage, type AiUsageStatus } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

let sharedUsage: AiUsageStatus | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<(usage: AiUsageStatus | null) => void>();
let pollId: number | null = null;

function publish(next: AiUsageStatus | null) {
  sharedUsage = next;
  listeners.forEach((listener) => listener(next));
}

function refreshUsage() {
  if (inflight) return inflight;
  inflight = getAiUsage()
    .then((usage) => publish(usage))
    .catch(() => publish(null))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function useAiQuota() {
  const { user } = useAuth();
  const [usage, setUsage] = useState<AiUsageStatus | null>(sharedUsage);

  useEffect(() => {
    listeners.add(setUsage);
    void refreshUsage();
    if (pollId == null) {
      pollId = window.setInterval(() => void refreshUsage(), 60_000);
    }
    const onFocus = () => void refreshUsage();
    window.addEventListener("focus", onFocus);
    return () => {
      listeners.delete(setUsage);
      window.removeEventListener("focus", onFocus);
      if (listeners.size === 0 && pollId != null) {
        window.clearInterval(pollId);
        pollId = null;
      }
    };
  }, [user?.id]);

  return usage && usage.enabled ? `${usage.used}/${usage.limit}` : null;
}

export function AccountStatus({
  compact = false,
  inline = false,
  className,
}: {
  compact?: boolean;
  inline?: boolean;
  className?: string;
}) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const quota = useAiQuota();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const name = !mounted || loading ? t("common.guest") : user?.name || t("common.guest");
  const shownQuota = mounted ? quota : null;
  const title = shownQuota ? `${name} · AI ${shownQuota}` : name;

  if (inline) {
    return (
      <p
        className={cn(
          "min-w-0 truncate text-[11px] text-ink-500 dark:text-ink-400",
          className
        )}
        title={title}
      >
        {mounted && user ? (
          <>
            <span className="text-ink-700 dark:text-ink-200">{name}</span>
            {shownQuota ? ` · AI ${shownQuota}` : null}
          </>
        ) : (
          <>
            {shownQuota ? `AI ${shownQuota} · ` : null}
            <Link
              href="/login"
              className="text-accent-700 hover:underline dark:text-accent-300"
            >
              {t("common.login")}
            </Link>
          </>
        )}
      </p>
    );
  }

  if (compact) {
    return (
      <p
        className={cn(
          "truncate px-0.5 text-center text-[10px] leading-tight text-ink-400",
          className
        )}
        title={title}
      >
        {shownQuota ?? (mounted && user ? t("account.signedIn") : t("common.guest"))}
      </p>
    );
  }

  return (
    <p
      className={cn("truncate px-2.5 text-xs text-ink-500 dark:text-ink-400", className)}
      title={title}
    >
      <span className="font-medium text-ink-700 dark:text-ink-200">{name}</span>
      {shownQuota ? ` · AI ${shownQuota}` : null}
    </p>
  );
}

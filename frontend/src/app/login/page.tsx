"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { BrandLockup } from "@/components/brand/AxiomMark";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { SiteFooter, SiteNav } from "@/components/layout/SiteNav";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

function resolveNext(raw: string | null): string {
  const next = raw || "";
  if (!next.startsWith("/") || next.startsWith("//")) return "/home";
  if (next === "/") return "/home";
  if (next === "/community" || next === "/community/board" || next === "/community/advice") {
    return "/tongjie";
  }
  if (next.startsWith("/community/books")) return "/tongjie/books";
  if (next.startsWith("/community/plan")) return "/tongjie/plan";
  const thread = next.match(/^\/community\/board\/(\d+)/);
  if (thread) return `/tongjie/p/${thread[1]}`;
  return next;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const dest = resolveNext(params.get("next"));
  const { user, loading, login, register } = useAuth();
  const { t } = useI18n();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fromTongjie = dest.startsWith("/tongjie");

  useEffect(() => {
    if (!loading && user) router.replace(dest);
  }, [loading, user, router, dest]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "register") {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      router.replace(dest);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t("login.failed");
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav compact />
      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-12">
        <div className="glass-float rounded-container p-6 sm:p-8">
        <div className="mb-8">
          <BrandLockup />
          <p className="mt-3 text-[13px] text-ink-500">
            {fromTongjie
              ? mode === "login"
                ? t("login.toCommunity")
                : t("login.registerCommunity")
              : mode === "login"
                ? t("login.sync")
                : t("login.createHint")}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-btn glass-inset p-1 text-[13.5px]">
          <button
            type="button"
            className={`rounded-[7px] py-2 transition duration-150 ${
              mode === "login"
                ? "bg-white/80 text-ink-950 shadow-soft dark:bg-white/10 dark:text-white"
                : "text-ink-500 hover:text-ink-800 dark:hover:text-ink-200"
            }`}
            onClick={() => {
              setMode("login");
              setError(null);
            }}
          >
            {t("common.login")}
          </button>
          <button
            type="button"
            className={`rounded-[7px] py-2 transition duration-150 ${
              mode === "register"
                ? "bg-white/80 text-ink-950 shadow-soft dark:bg-white/10 dark:text-white"
                : "text-ink-500 hover:text-ink-800 dark:hover:text-ink-200"
            }`}
            onClick={() => {
              setMode("register");
              setError(null);
            }}
          >
            {t("common.register")}
          </button>
        </div>

        <GoogleSignInButton
          onError={(msg) => setError(msg)}
          onSuccess={() => {
            router.replace(dest);
            router.refresh();
          }}
        />
        <div className="my-5 flex items-center gap-3 text-xs text-ink-400">
          <div className="h-px flex-1 bg-ink-200 dark:bg-white/10" />
          {t("login.orEmail")}
          <div className="h-px flex-1 bg-ink-200 dark:bg-white/10" />
        </div>

        <form className="space-y-3" onSubmit={onSubmit}>
          {mode === "register" ? (
            <label className="block text-sm">
              <span className="label-quiet">{t("login.name")}</span>
              <input
                className="field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                minLength={1}
                maxLength={120}
              />
            </label>
          ) : null}

          <label className="block text-sm">
            <span className="label-quiet">{t("login.email")}</span>
            <input
              type="email"
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="block text-sm">
            <span className="label-quiet">{t("login.password")}</span>
            <input
              type="password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 8 : 1}
            />
          </label>

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              {error}
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className="btn-primary mt-1 h-11 w-full">
            {submitting ? t("login.working") : mode === "login" ? t("common.login") : t("login.create")}
          </button>
        </form>

        <div className="mt-8 flex flex-col items-center gap-2 text-center text-[13px] text-ink-500">
          <Link href={fromTongjie ? dest : "/home"} className="hover:text-ink-800 dark:hover:text-ink-200">
            {fromTongjie ? t("login.skipCommunity") : t("login.guest")}
          </Link>
        </div>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

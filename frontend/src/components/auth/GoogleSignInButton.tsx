"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleIcon } from "@/components/brand/GoogleIcon";
import { authConfig } from "@/lib/api";
import { useAuth } from "@/lib/auth";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, config: Record<string, unknown>) => void;
          prompt: (notification?: (n: { isNotDisplayed?: () => boolean; getNotDisplayedReason?: () => string }) => void) => void;
        };
      };
    };
  }
}

function loadGisScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-google-gis]");
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Google 腳本載入失敗")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleGis = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google 腳本載入失敗"));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  onError,
  onSuccess,
}: {
  onError?: (message: string) => void;
  onSuccess?: () => void;
}) {
  const { loginWithGoogle } = useAuth();
  const gisHostRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef(loginWithGoogle);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loginRef.current = loginWithGoogle;
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [loginWithGoogle, onSuccess, onError]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const cfg = await authConfig();
        if (cancelled) return;
        const id = (cfg.google_client_id || "").trim();
        setEnabled(Boolean(cfg.google_enabled && id));
        if (!cfg.google_enabled || !id) return;

        await loadGisScript();
        if (cancelled || !gisHostRef.current || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: id,
          context: "signin",
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: async (response: { credential?: string }) => {
            try {
              setBusy(true);
              if (!response.credential) throw new Error("未取得 Google 憑證");
              await loginRef.current(response.credential);
              onSuccessRef.current?.();
            } catch (err) {
              onErrorRef.current?.(
                err instanceof Error ? err.message : "Google 登入失敗"
              );
            } finally {
              setBusy(false);
            }
          },
        });

        gisHostRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(gisHostRef.current, {
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          width: Math.min(360, gisHostRef.current.clientWidth || 320),
          logo_alignment: "left",
        });
        setReady(true);
        setFailed(false);
      } catch (err) {
        if (!cancelled) {
          setFailed(true);
          onErrorRef.current?.(
            err instanceof Error ? err.message : "無法初始化 Google 登入"
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function triggerGoogle() {
    if (busy) return;
    const host = gisHostRef.current;
    const btn =
      (host?.querySelector("div[role='button']") as HTMLElement | null) ||
      (host?.querySelector("iframe") as HTMLElement | null);
    if (btn) {
      btn.click();
      return;
    }
    window.google?.accounts.id.prompt((notification) => {
      if (notification?.isNotDisplayed?.()) {
        onErrorRef.current?.(
          "瀏覽器阻擋了 Google 登入視窗，請允許彈出視窗後再試一次。"
        );
      }
    });
  }

  if (!enabled) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-3 py-3 text-xs text-ink-500 dark:border-ink-700 dark:bg-ink-900/50 dark:text-ink-400">
        <GoogleIcon className="h-5 w-5 shrink-0" />
        Google 登入設定中（後端需 GOOGLE_CLIENT_ID）
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!ready ? (
        <button
          type="button"
          disabled={!failed || busy}
          onClick={failed ? triggerGoogle : undefined}
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-ink-200 bg-white px-4 py-2.5 text-sm font-medium text-ink-800 transition hover:bg-ink-50 disabled:opacity-60 dark:border-white/10 dark:bg-ink-900 dark:text-ink-100 dark:hover:bg-ink-800"
        >
          <GoogleIcon className="h-5 w-5 shrink-0" />
          {failed ? "使用 Google 登入" : "載入 Google 登入…"}
        </button>
      ) : null}
      {/* GIS host stays in layout so renderButton can measure a real width. */}
      <div className={ready ? "flex justify-center overflow-hidden rounded-xl" : "flex justify-center overflow-hidden rounded-xl opacity-0"}>
        <div ref={gisHostRef} className="min-h-[44px] w-full max-w-[360px]" />
      </div>
      {ready && busy ? <p className="text-center text-xs text-ink-400">登入中…</p> : null}
    </div>
  );
}

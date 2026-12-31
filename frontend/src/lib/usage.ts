import { API_BASE, apiHeaders } from "@/lib/api";

export type UsageSpan = { started_at: string; last_seen_at: string };

export type UsageSummary = {
  days: number;
  visitors: number;
  visits: number;
  guest_visitors: number;
  login_visitors: number;
  returning_visitors: number;
  pages: { group: string; views: number; duration_ms: number }[];
  exit_pages: { path: string; count: number }[];
  sources?: { source: string; count: number }[];
  exam_opens?: {
    total: number;
    visitors: number;
    categories: Record<string, number>;
    top: { category: string; target: string; count: number; visitors: number }[];
  };
  devices: Record<string, number>;
  locales: Record<string, number>;
  themes: Record<string, number>;
  recent: {
    user_id: number;
    name: string;
    account_kind: string;
    days: number;
    entry_path: string;
    exit_path: string;
    device: string;
    locale: string;
    theme: string;
    source?: string;
    duration_ms: number;
    started_at?: string;
    last_seen_at: string;
  }[];
  return_days: {
    user_id: number;
    name: string;
    account_kind: string;
    days: string[];
    day_times?: Record<string, UsageSpan[]>;
  }[];
};

export type OwnerFeedback = {
  id: number;
  kind: string;
  body: string;
  page: string;
  contact: string;
  user_id: number;
  name: string;
  account_kind: string;
  created_at: string;
};

const VISIT_KEY = "axiom_visit_id";
const VISIT_ACTIVE_KEY = "axiom_visit_active_ms";
const VISIT_SEEN_KEY = "axiom_visit_seen";
const VISIT_SOURCE_KEY = "axiom_visit_source";
const VISIT_TIMEOUT_MS = 30 * 60 * 1000;

const memoryStore = new Map<string, string>();

function readStore(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? memoryStore.get(key) ?? "";
  } catch {
    return memoryStore.get(key) ?? "";
  }
}

function writeStore(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Private mode: the in-memory copy still covers this page load.
  }
}

export function newUsageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

// Only the host or campaign name is kept, never the full referring URL.
function detectSource(): string {
  const params = new URLSearchParams(window.location.search);
  const tagged = (params.get("utm_source") || params.get("ref") || "").trim().slice(0, 80);
  if (tagged) return tagged;
  const ua = navigator.userAgent;
  // Threads' in-app browser also carries Instagram markers, so check it first.
  if (/Barcelona|Threads/i.test(ua)) return "threads";
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) return host.slice(0, 80);
    }
  } catch {
    // Ignore malformed referrers.
  }
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/\bLine\//i.test(ua)) return "line";
  return "direct";
}

export function visitExpired(): boolean {
  const seen = Number(readStore(VISIT_SEEN_KEY));
  return seen > 0 && Date.now() - seen > VISIT_TIMEOUT_MS;
}

export function currentVisitId(): string {
  if (typeof window === "undefined") return "";
  let id = readStore(VISIT_KEY);
  if (id.length < 8 || !readStore(VISIT_SEEN_KEY) || visitExpired()) {
    id = newUsageId();
    writeStore(VISIT_KEY, id);
    writeStore(VISIT_ACTIVE_KEY, "0");
    writeStore(VISIT_SEEN_KEY, String(Date.now()));
    writeStore(VISIT_SOURCE_KEY, detectSource());
  }
  return id;
}

export function currentVisitSource(): string {
  currentVisitId();
  return readStore(VISIT_SOURCE_KEY);
}

export function addVisitTime(ms: number): number {
  const total = (Number(readStore(VISIT_ACTIVE_KEY)) || 0) + Math.max(0, ms);
  writeStore(VISIT_ACTIVE_KEY, String(Math.round(total)));
  writeStore(VISIT_SEEN_KEY, String(Date.now()));
  return Math.round(total);
}

export function deviceKind(): "phone" | "computer" {
  if (typeof window === "undefined") return "computer";
  const mobileUa = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  return mobileUa || window.innerWidth < 768 ? "phone" : "computer";
}

export function currentLocale(): "zh-Hant" | "en" {
  try {
    return window.localStorage.getItem("axiom_lang") === "en" ? "en" : "zh-Hant";
  } catch {
    return "zh-Hant";
  }
}

export function currentTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

let queue: Promise<unknown> = Promise.resolve();

function post(path: string, payload: object): Promise<unknown> {
  try {
    return fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: apiHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    return Promise.resolve();
  }
}

export function sendUsagePing(
  payload: {
    visit_id: string;
    page_view_id: string;
    source: string;
    path: string;
    event: "enter" | "heartbeat" | "leave";
    duration_ms: number;
    visit_ms: number;
    device: "phone" | "computer";
    locale: "zh-Hant" | "en";
    theme: "light" | "dark";
  },
  immediate = false
): void {
  if (typeof window === "undefined") return;
  if (immediate) {
    // The page may be closing, so this one cannot wait in the queue.
    void post("/api/usage/ping", payload);
    return;
  }
  queue = queue.then(() => post("/api/usage/ping", payload));
}

export function trackExamOpen(category: "past" | "mock" | "practice", target: string): void {
  if (typeof window === "undefined") return;
  void post("/api/usage/exam-open", { visit_id: currentVisitId(), category, target: target.slice(0, 160) });
}

export async function fetchUsageSummary(key: string, days = 14): Promise<UsageSummary> {
  const res = await fetch(`${API_BASE}/api/usage/summary?days=${days}`, {
    cache: "no-store",
    headers: apiHeaders({ "X-Axiom-Analytics": key }),
  });
  if (!res.ok) throw new Error(res.status === 404 ? "查看碼不對，或還沒設定查看碼。" : "讀取失敗");
  return res.json() as Promise<UsageSummary>;
}

export async function fetchOwnerFeedback(key: string): Promise<OwnerFeedback[]> {
  const res = await fetch(`${API_BASE}/api/usage/feedback`, {
    cache: "no-store",
    headers: apiHeaders({ "X-Axiom-Analytics": key }),
  });
  if (!res.ok) throw new Error(res.status === 404 ? "查看碼不對，或還沒設定查看碼。" : "讀取失敗");
  return res.json() as Promise<OwnerFeedback[]>;
}

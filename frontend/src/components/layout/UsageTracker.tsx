"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  addVisitTime,
  currentLocale,
  currentTheme,
  currentVisitId,
  currentVisitSource,
  deviceKind,
  newUsageId,
  sendUsagePing,
  visitExpired,
} from "@/lib/usage";

const TICK_MS = 1000;
const FIRST_REPORT_MS = 5000;
const REPORT_MS = 15000;
// Long enough to read a page of an essay without touching the screen.
const IDLE_MS = 5 * 60 * 1000;
const ACTIVITY = ["pointerdown", "keydown", "scroll", "touchstart", "wheel", "mousemove"] as const;

type PageView = {
  id: string;
  visitId: string;
  source: string;
  path: string;
  activeMs: number;
  visitMs: number;
  sentMs: number;
  sentAt: number;
  reports: number;
};

// Module state survives React's development remount, so one view is counted once.
let view: PageView | null = null;
let lastTick = 0;
let lastActivity = 0;
let visible = false;

function send(target: PageView, event: "enter" | "heartbeat" | "leave", immediate = false) {
  target.sentMs = target.activeMs;
  target.sentAt = Date.now();
  sendUsagePing(
    {
      visit_id: target.visitId,
      page_view_id: target.id,
      source: target.source,
      path: target.path,
      event,
      duration_ms: Math.round(target.activeMs),
      visit_ms: target.visitMs,
      device: deviceKind(),
      locale: currentLocale(),
      theme: currentTheme(),
    },
    immediate
  );
}

function accumulate() {
  const now = Date.now();
  const gap = now - lastTick;
  lastTick = now;
  if (!view || !visible || gap <= 0) return;
  const counted = Math.min(now, lastActivity + IDLE_MS) - (now - gap);
  if (counted <= 0) return;
  view.activeMs += counted;
  view.visitMs = addVisitTime(counted);
}

function start(path: string) {
  const now = Date.now();
  const visitId = currentVisitId();
  view = {
    id: newUsageId(),
    visitId,
    source: currentVisitSource(),
    path,
    activeMs: 0,
    visitMs: addVisitTime(0),
    sentMs: 0,
    sentAt: now,
    reports: 0,
  };
  lastTick = now;
  lastActivity = now;
  visible = document.visibilityState !== "hidden";
  send(view, "enter");
}

function resumeIfExpired() {
  if (view && visitExpired()) start(view.path);
}

function onActivity() {
  if (!view || !visible) return;
  const now = Date.now();
  if (now - lastActivity < 500) return;
  accumulate();
  lastActivity = now;
  resumeIfExpired();
}

function onHide() {
  if (!view || !visible) return;
  accumulate();
  visible = false;
  send(view, "leave", true);
}

function onShow() {
  if (!view || visible) return;
  lastTick = Date.now();
  lastActivity = lastTick;
  visible = true;
  if (visitExpired()) start(view.path);
  else send(view, "heartbeat");
}

function onVisibility() {
  if (document.visibilityState === "hidden") onHide();
  else onShow();
}

function tick() {
  if (!view || !visible) return;
  accumulate();
  const wait = view.reports === 0 ? FIRST_REPORT_MS : REPORT_MS;
  if (view.activeMs > view.sentMs && Date.now() - view.sentAt >= wait) {
    view.reports += 1;
    send(view, "heartbeat");
  }
}

let listening = false;

function listen() {
  if (listening) return;
  listening = true;
  window.setInterval(tick, TICK_MS);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onHide);
  window.addEventListener("pageshow", onVisibility);
  for (const name of ACTIVITY) window.addEventListener(name, onActivity, { capture: true, passive: true });
}

export function UsageTracker() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    if (view?.path === pathname) return;
    if (view) {
      accumulate();
      send(view, "leave");
      view = null;
    }
    if (pathname.startsWith("/internal")) return;
    listen();
    start(pathname);
  }, [pathname]);

  return null;
}

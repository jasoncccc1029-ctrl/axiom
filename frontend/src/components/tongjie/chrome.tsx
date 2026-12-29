"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type ChromeState = {
  ready: boolean;
  navCollapsed: boolean;
  railCollapsed: boolean;
  headerCollapsed: boolean;
  toggleNav: () => void;
  toggleRail: () => void;
  toggleHeader: () => void;
};

const ChromeContext = createContext<ChromeState | null>(null);

const KEYS = {
  nav: "tongjie-layout-nav",
  rail: "tongjie-layout-rail",
  header: "tongjie-layout-header",
} as const;

function readFlag(key: string, fallback: boolean) {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return fallback;
    return value === "1";
  } catch {
    return fallback;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // ignore
  }
}

export function TongjieChromeProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(true);
  const [railCollapsed, setRailCollapsed] = useState(true);
  const [headerCollapsed, setHeaderCollapsed] = useState(false);

  useEffect(() => {
    setNavCollapsed(readFlag(KEYS.nav, true));
    setRailCollapsed(readFlag(KEYS.rail, true));
    setHeaderCollapsed(readFlag(KEYS.header, false));
    setReady(true);
  }, []);

  const toggleNav = useCallback(() => {
    setNavCollapsed((prev) => {
      const next = !prev;
      writeFlag(KEYS.nav, next);
      return next;
    });
  }, []);

  const toggleRail = useCallback(() => {
    setRailCollapsed((prev) => {
      const next = !prev;
      writeFlag(KEYS.rail, next);
      return next;
    });
  }, []);

  const toggleHeader = useCallback(() => {
    setHeaderCollapsed((prev) => {
      const next = !prev;
      writeFlag(KEYS.header, next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      ready,
      navCollapsed,
      railCollapsed,
      headerCollapsed,
      toggleNav,
      toggleRail,
      toggleHeader,
    }),
    [ready, navCollapsed, railCollapsed, headerCollapsed, toggleNav, toggleRail, toggleHeader]
  );

  return <ChromeContext.Provider value={value}>{children}</ChromeContext.Provider>;
}

const FALLBACK: ChromeState = {
  ready: true,
  navCollapsed: true,
  railCollapsed: true,
  headerCollapsed: false,
  toggleNav: () => {},
  toggleRail: () => {},
  toggleHeader: () => {},
};

export function useTongjieChrome() {
  return useContext(ChromeContext) ?? FALLBACK;
}

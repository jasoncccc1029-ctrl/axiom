"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { GlassRoot } from "@/components/layout/GlassRoot";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { UsageTracker } from "@/components/layout/UsageTracker";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/lib/auth";
import { LocaleProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { cn } from "@/lib/utils";

function ShellBody({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const fullBleed = pathname === "/tutor";

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />
      <main
        className={cn(
          "min-w-0 flex-1",
          fullBleed
            ? "flex flex-col overflow-hidden pt-12 md:pt-0"
            : "overflow-y-auto overscroll-contain px-4 pb-24 pt-16 md:px-8 md:pb-16 md:pt-10 lg:px-12"
        )}
      >
        {fullBleed ? children : <div className="mx-auto w-full max-w-6xl">{children}</div>}
      </main>
      <MobileTabBar />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const tongjie = pathname.startsWith("/tongjie");
  const marketing = pathname === "/" || pathname === "/login";
  const standalone = marketing || tongjie || pathname.startsWith("/internal");

  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <ToastProvider>
            <GlassRoot atmosphere={marketing}>
              <UsageTracker />
              {standalone ? children : <ShellBody>{children}</ShellBody>}
              <CommandPalette />
            </GlassRoot>
          </ToastProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

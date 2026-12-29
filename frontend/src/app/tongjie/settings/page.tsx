"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, FileDown, FileText, ListChecks, LogOut, MessageSquareText, Moon, Sun, Swords } from "lucide-react";
import { PageHeader, LINE, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/tongjie/essays", label: "範文", hint: "24 篇原創練習文", icon: FileText },
  { href: "/tongjie/exams", label: "考卷", hint: "歷屆試題與模擬考", icon: FileDown },
  { href: "/tongjie/plan", label: "今晚計畫", hint: "選科目、加入任務、勾選完成", icon: ListChecks },
  { href: "/tongjie/books", label: "書榜", hint: "依蝦皮已售排，可連去購買", icon: BookOpen },
  { href: "/tongjie/quiz", label: "學測對戰", hint: "限時四選一，最後一題翻倍", icon: Swords },
  { href: "/tongjie/feedback", label: "意見回饋", hint: "哪裡不好用、想加什麼，都可以寫", icon: MessageSquareText },
];

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { resolved, toggle, mode, setMode } = useTheme();
  const router = useRouter();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title="設定" subtitle="外觀、帳號，以及學習工具入口。" />
      <section className="px-4 py-5">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">帳號</h2>
        <div className={cn("mt-3 rounded-2xl border px-4 py-4", LINE)}>
          {user ? (
            <>
              <p className="text-[16px] font-semibold">{user.name}</p>
              <p className="mt-0.5 text-[13px] text-neutral-500">{user.email}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/tongjie/me" className={btn("soft", "sm")}>
                  看個人頁
                </Link>
                <button
                  type="button"
                  className={btn("ghost", "sm")}
                  onClick={() => {
                    logout();
                    router.push("/tongjie");
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  登出
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[15px] leading-6 text-neutral-600 dark:text-neutral-300">登入後才能發文、回覆、評分。</p>
              <Link href="/login?next=/tongjie/settings" className={btn("accent", "md", "mt-4")}>
                登入
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="px-4 pb-5">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">外觀</h2>
        <div className={cn("mt-3 rounded-2xl border px-4 py-4", LINE)}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[15px] font-medium">目前是{resolved === "dark" ? "深色" : "淺色"}</p>
              <p className="mt-0.5 text-[13px] text-neutral-500">可跟隨系統，或固定淺色／深色。</p>
            </div>
            <button type="button" onClick={toggle} className={btn("soft", "sm")} aria-label="切換外觀">
              {resolved === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              切換
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["light", "dark", "system"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition",
                  mode === item ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300"
                )}
              >
                {item === "light" ? "淺色" : item === "dark" ? "深色" : "跟隨系統"}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-8">
        <h2 className="text-[13px] font-semibold tracking-wide text-neutral-500">學習工具</h2>
        <ul className={cn("mt-3 overflow-hidden rounded-2xl border", LINE)}>
          {LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href} className={cn("border-b last:border-b-0", LINE)}>
                <Link href={item.href} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-neutral-50 dark:hover:bg-white/[0.03]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{item.label}</span>
                    <span className="block text-[12.5px] text-neutral-500">{item.hint}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/" className="mt-5 inline-flex text-[13.5px] text-neutral-500 transition hover:text-neutral-900 dark:hover:text-white">
          回 Axiom 學習
        </Link>
      </section>
    </div>
  );
}

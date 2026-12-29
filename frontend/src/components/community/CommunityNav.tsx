"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/community", label: "總覽" },
  { href: "/community/books", label: "參考書" },
  { href: "/community/plan", label: "計畫" },
  { href: "/community/advice", label: "學長姐" },
  { href: "/community/board", label: "看板" },
];

export function CommunityNav() {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto pb-1">
      {links.map((item) => {
        const active =
          item.href === "/community"
            ? pathname === "/community"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-sm",
              active
                ? "bg-ink-950 text-white dark:bg-ink-100 dark:text-ink-950"
                : "text-ink-500 hover:bg-white/80 hover:text-ink-950 dark:hover:bg-ink-800 dark:hover:text-ink-50"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

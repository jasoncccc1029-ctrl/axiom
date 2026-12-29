import type { Metadata } from "next";
import { TongjieShell } from "@/components/tongjie/Shell";

export const metadata: Metadata = {
  title: "Axiom community · 116 學測",
  description: "這屆學測生的討論、書榜、範文與考卷。不是大考中心官方。",
  openGraph: {
    title: "Axiom community · 116 學測",
    description: "這屆學測生用的討論串與書榜。不是大考中心官方。",
    locale: "zh_TW",
    type: "website",
  },
};

export default function TongjieLayout({ children }: { children: React.ReactNode }) {
  return <TongjieShell>{children}</TongjieShell>;
}

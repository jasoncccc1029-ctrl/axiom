import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "總覽",
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

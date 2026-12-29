"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950 dark:text-white">
        {t("notFound.title")}
      </h1>
      <p className="mt-2 text-sm leading-6 text-ink-500">{t("notFound.body")}</p>
      <Link href="/" className="btn-primary mt-6 w-fit">
        {t("notFound.home")}
      </Link>
    </div>
  );
}

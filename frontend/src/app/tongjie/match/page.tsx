"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserRoundSearch } from "lucide-react";
import { EmptyState, PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { SUBJECTS } from "@/lib/community";
import { getCohortMe, listMatches, updateCohortMe, type CohortProfile, type MatchPerson } from "@/lib/cohort";

export default function MatchPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [me, setMe] = useState<CohortProfile | null>(null);
  const [rows, setRows] = useState<MatchPerson[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listMatches().then(setRows).catch(() => setRows([]));
    if (user) void getCohortMe().then(setMe).catch(() => setMe(null));
  }, [user]);

  async function save(patch: Partial<CohortProfile>) {
    try {
      const next = await updateCohortMe(patch);
      setMe(next);
      setRows(await listMatches());
    } catch (err) {
      setError(err instanceof Error ? err.message : "儲存失敗");
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.match")} subtitle={t("page.matchSubtitle")} />
      {!user ? (
        <p className="px-4 py-4 text-[14px] text-neutral-500">
          登入後才能決定要不要公開配對資料。<Link href="/login?next=/tongjie/match" className="ml-2 text-accent-600">登入</Link>
        </p>
      ) : null}
      {me ? (
        <section className="space-y-3 border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" checked={me.match_opt_in} onChange={(e) => void save({ match_opt_in: e.target.checked })} />
            公開我的配對資料
          </label>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subject) => {
              const active = me.match_subjects.includes(subject);
              return (
                <button
                  key={subject}
                  type="button"
                  className={btn(active ? "accent" : "soft", "sm")}
                  onClick={() =>
                    void save({
                      match_subjects: active ? me.match_subjects.filter((item) => item !== subject) : [...me.match_subjects, subject],
                    })
                  }
                >
                  {subject}
                </button>
              );
            })}
          </div>
          {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
        </section>
      ) : null}
      {rows.length === 0 ? <EmptyState icon={UserRoundSearch} title="目前沒有公開配對的人" hint="有人選擇公開後，才會出現在這裡。" /> : null}
      {rows.map((person) => (
        <Link key={person.handle} href={`/tongjie/u/${person.handle}`} className="block border-b border-black/[0.08] px-4 py-3.5 dark:border-white/[0.1]">
          <p className="text-[15px] font-semibold">{person.name}</p>
          <p className="text-[13px] text-neutral-500">
            {[person.grade, person.city, person.subjects.join("、")].filter(Boolean).join(" · ") || "尚未填科目"}
          </p>
        </Link>
      ))}
    </div>
  );
}

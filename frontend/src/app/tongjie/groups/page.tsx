"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { EmptyState, FIELD_BOX, PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { BOARDS } from "@/lib/community";
import { createGroup, joinGroup, leaveGroup, listGroups, type StudyGroup } from "@/lib/cohort";

export default function GroupsPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<StudyGroup[]>([]);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("數學A");
  const [blurb, setBlurb] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listGroups().then(setRows).catch(() => setRows([]));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await createGroup({ name, subject, blurb });
      setRows((prev) => [created, ...prev]);
      setName("");
      setBlurb("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "建立失敗");
    }
  }

  async function toggle(group: StudyGroup) {
    const next = group.joined ? await leaveGroup(group.id) : await joinGroup(group.id);
    setRows((prev) => prev.map((item) => (item.id === group.id ? next : item)));
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("nav.groups")} subtitle={t("page.groupsSubtitle")} />
      {user ? (
        <form onSubmit={(e) => void submit(e)} className="space-y-2 border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="讀書會名稱" className={FIELD_BOX} />
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className={FIELD_BOX}>
            {BOARDS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input value={blurb} onChange={(e) => setBlurb(e.target.value)} placeholder="一句話說明，例如每晚一題" className={FIELD_BOX} />
          <button type="submit" className={btn("accent", "md")} disabled={!name.trim()}>建立</button>
          {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
        </form>
      ) : (
        <p className="px-4 py-4 text-[14px] text-neutral-500">
          登入後可以建立或加入。<Link href="/login?next=/tongjie/groups" className="ml-2 text-accent-600">登入</Link>
        </p>
      )}
      {rows.length === 0 ? <EmptyState icon={Users} title="還沒有讀書會" hint="你可以先開一個只讀同一科的小組。" /> : null}
      {rows.map((group) => (
        <div key={group.id} className="flex items-center justify-between gap-3 border-b border-black/[0.08] px-4 py-3.5 dark:border-white/[0.1]">
          <div>
            <p className="text-[15px] font-semibold">{group.name}</p>
            <p className="text-[13px] text-neutral-500">{group.subject || "不限科目"} · {group.member_count} 人 {group.blurb ? `· ${group.blurb}` : ""}</p>
          </div>
          {user ? (
            <button type="button" className={btn(group.joined ? "soft" : "accent", "sm")} onClick={() => void toggle(group)}>
              {group.joined ? "離開" : "加入"}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

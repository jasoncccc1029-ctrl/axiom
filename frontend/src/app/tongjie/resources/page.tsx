"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { EmptyState, FIELD_BOX, PageHeader, btn } from "@/components/tongjie/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { BOARDS } from "@/lib/community";
import { createResource, listResources, type ResourceItem } from "@/lib/cohort";

export default function ResourcesPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [rows, setRows] = useState<ResourceItem[]>([]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("筆記");
  const [subject, setSubject] = useState("英文");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [ok, setOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listResources().then(setRows).catch(() => setRows([]));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await createResource({ title, kind, subject, body, link, copyright_ok: ok });
      setRows(await listResources());
      setTitle("");
      setBody("");
      setLink("");
      setOk(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "分享失敗");
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader title={t("more.resources")} subtitle={t("page.resourcesSubtitle")} />
      {user ? (
        <form onSubmit={(e) => void submit(e)} className="space-y-2 border-b border-black/[0.08] px-4 py-4 dark:border-white/[0.1]">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="標題" className={FIELD_BOX} />
          <div className="grid grid-cols-2 gap-2">
            <select value={kind} onChange={(e) => setKind(e.target.value)} className={FIELD_BOX}>
              {["筆記", "講義", "連結", "其他"].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className={FIELD_BOX}>
              {BOARDS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="這份資源怎麼用" className={FIELD_BOX} rows={3} />
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="可選連結" className={FIELD_BOX} />
          <label className="flex items-center gap-2 text-[13px] text-neutral-600 dark:text-neutral-300">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
            我確認這是我有權分享的內容
          </label>
          <button type="submit" className={btn("accent", "md")} disabled={!ok || !title.trim() || !body.trim()}>分享</button>
          {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
        </form>
      ) : (
        <p className="px-4 py-4 text-[14px] text-neutral-500">
          登入後可以分享。<Link href="/login?next=/tongjie/resources" className="ml-2 text-accent-600">登入</Link>
        </p>
      )}
      {rows.length === 0 ? <EmptyState icon={FolderOpen} title="還沒有人分享資源" hint="先放一份你自己整理、而且有權公開的筆記。" /> : null}
      {rows.map((row) => (
        <article key={row.id} className="border-b border-black/[0.08] px-4 py-3.5 dark:border-white/[0.1]">
          <p className="text-[12px] text-neutral-500">{row.kind} · {row.subject || "不限科目"} · {row.author_name}</p>
          <h2 className="mt-1 text-[15px] font-semibold">{row.title}</h2>
          <p className="mt-1 whitespace-pre-wrap text-[14px] leading-6 text-neutral-700 dark:text-neutral-300">{row.body}</p>
          {row.link ? (
            <a href={row.link} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[13px] text-accent-600">
              開啟連結
            </a>
          ) : null}
        </article>
      ))}
    </div>
  );
}

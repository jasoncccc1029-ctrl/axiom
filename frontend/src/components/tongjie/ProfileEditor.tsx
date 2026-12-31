"use client";

import { useState, type FormEvent } from "react";
import { Sheet } from "@/components/tongjie/Sheet";
import { Button, FIELD_BOX } from "@/components/tongjie/ui";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/lib/auth";
import { updateCohortMe, type CohortProfile } from "@/lib/cohort";
import { forgetFeedSnapshot } from "@/lib/community";

const GRADES = ["高一", "高二", "高三", "重考"];
const LABEL = "mb-1 block text-[13px] font-medium text-neutral-500";

export function ProfileEditor({
  profile,
  onSaved,
  onClose,
}: {
  profile: CohortProfile;
  onSaved: (profile: CohortProfile) => void;
  onClose: () => void;
}) {
  const { renameUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(profile.name);
  const [grade, setGrade] = useState(profile.grade);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const grades = profile.grade && !GRADES.includes(profile.grade) ? [...GRADES, profile.grade] : GRADES;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const next = await updateCohortMe({
        ...(name.trim() !== profile.name ? { name: name.trim() } : {}),
        grade,
        city: city.trim(),
        bio: bio.trim(),
      });
      renameUser(next.name);
      forgetFeedSnapshot();
      onSaved(next);
      toast.push("已更新個人檔案", "success");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "儲存失敗");
      setBusy(false);
    }
  }

  return (
    <Sheet label="編輯個人檔案" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="-ml-2 rounded-full px-3 py-1.5 text-[15px] text-neutral-500 transition hover:bg-neutral-100 dark:hover:bg-white/[0.07]"
          >
            取消
          </button>
          <h2 className="text-[16px] font-semibold">編輯個人檔案</h2>
          <Button type="submit" variant="accent" size="sm" disabled={busy || !name.trim()}>
            {busy ? "儲存中" : "儲存"}
          </Button>
        </div>
        <p className="text-[13px] leading-5 text-neutral-500">這些資料會公開顯示在你的個人頁和貼文上，可以用暱稱。</p>
        <label className="block">
          <span className={LABEL}>名字</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className={FIELD_BOX} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={LABEL}>年級</span>
            <select value={grade} onChange={(e) => setGrade(e.target.value)} className={FIELD_BOX}>
              <option value="">不顯示</option>
              {grades.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>縣市</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={20} placeholder="例如 台中" className={FIELD_BOX} />
          </label>
        </div>
        <label className="block">
          <span className={LABEL}>自我介紹</span>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={160}
            rows={3}
            placeholder="想考的方向，或最近在準備什麼"
            className={`${FIELD_BOX} resize-none`}
          />
          <span className="block text-right text-[12px] tabular-nums text-neutral-400">{bio.length}/160</span>
        </label>
        {error ? <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">{error}</p> : null}
      </form>
    </Sheet>
  );
}

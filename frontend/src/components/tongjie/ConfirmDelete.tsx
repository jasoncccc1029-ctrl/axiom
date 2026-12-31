"use client";

import { useState } from "react";
import { Sheet } from "@/components/tongjie/Sheet";
import { Button } from "@/components/tongjie/ui";

export function ConfirmDelete({
  title,
  hint,
  onConfirm,
  onClose,
}: {
  title: string;
  hint: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "刪除失敗");
      setBusy(false);
    }
  }

  return (
    <Sheet label={title} onClose={onClose} busy={busy} narrow>
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <p className="mt-2 text-[14px] leading-6 text-neutral-600 dark:text-neutral-300">{hint}</p>
      {error ? <p role="alert" className="mt-2 text-[13px] text-red-600 dark:text-red-400">{error}</p> : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="soft" autoFocus disabled={busy} onClick={onClose}>
          取消
        </Button>
        <Button className="!bg-red-600 !text-white hover:!bg-red-700" disabled={busy} onClick={() => void confirm()}>
          {busy ? "刪除中" : "刪除"}
        </Button>
      </div>
    </Sheet>
  );
}

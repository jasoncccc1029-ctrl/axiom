"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookCover } from "@/components/tongjie/BookCover";
import type { Book } from "@/lib/community";

const HOLD_MS = 1000;
const PREVIEW_WIDTH = 196;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function HoldEnlargeBookLink({ book }: { book: Book }) {
  const coverRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const [preview, setPreview] = useState<{ left: number; top: number } | null>(null);

  function clearTimer() {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function hide() {
    clearTimer();
    setPreview(null);
  }

  function placePreview() {
    const node = coverRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const height = PREVIEW_WIDTH * (4 / 3);
    const left = clamp(rect.left + rect.width / 2 - PREVIEW_WIDTH / 2, 12, window.innerWidth - PREVIEW_WIDTH - 12);
    const top = clamp(rect.top + rect.height / 2 - height / 2, 12, window.innerHeight - height - 12);
    setPreview({ left, top });
  }

  useEffect(() => {
    if (!preview) return;
    const onMove = () => hide();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [preview]);

  useEffect(() => () => clearTimer(), []);

  return (
    <>
      <Link
        href={`/tongjie/books/${book.id}`}
        className="group w-[92px] shrink-0 transition active:scale-95"
        onMouseEnter={() => {
          clearTimer();
          timerRef.current = window.setTimeout(placePreview, HOLD_MS);
        }}
        onMouseLeave={hide}
        onPointerDown={hide}
      >
        <div ref={coverRef}>
          <BookCover
            title={book.title}
            publisher={book.publisher}
            subject={book.subject}
            palette={book.palette}
            cover={book.cover}
            className="transition duration-200 group-hover:-translate-y-0.5"
          />
        </div>
        <p className="mt-2 line-clamp-2 text-[12.5px] font-medium leading-4">{book.title}</p>
      </Link>
      {preview
        ? createPortal(
            <div
              className="tj-cover-hold pointer-events-none fixed z-[80]"
              style={{ left: preview.left, top: preview.top, width: PREVIEW_WIDTH }}
              aria-hidden
            >
              <BookCover
                title={book.title}
                publisher={book.publisher}
                subject={book.subject}
                palette={book.palette}
                cover={book.cover}
                className="w-full shadow-[0_18px_40px_rgba(0,0,0,0.28)]"
              />
            </div>,
            document.body
          )
        : null}
    </>
  );
}

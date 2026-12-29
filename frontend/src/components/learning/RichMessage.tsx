"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { Fragment, type ReactNode } from "react";

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      throwOnError: false,
      displayMode,
      strict: "ignore",
      output: "html",
    });
  } catch {
    return tex;
  }
}

function renderBold(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}-b-${i}`}>{part.slice(2, -2)}</strong>;
    }
    return <Fragment key={`${keyPrefix}-t-${i}`}>{part}</Fragment>;
  });
}

/** Render assistant text with KaTeX math ($...$ / $$...$$) and **bold**. */
export function RichMessage({ content }: { content: string }) {
  // Split into display math, inline math, and plain text
  const chunks = content.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);

  return (
    <div className="whitespace-pre-wrap text-ink-800 dark:text-ink-100 [&_.katex]:text-[1.05em] [&_.katex]:text-inherit [&_.katex-display]:my-2 [&_.katex-display]:overflow-x-auto">
      {chunks.map((chunk, i) => {
        if (chunk.startsWith("$$") && chunk.endsWith("$$")) {
          const html = renderKatex(chunk.slice(2, -2), true);
          return (
            <span
              key={`d-${i}`}
              className="block"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        if (chunk.startsWith("$") && chunk.endsWith("$") && chunk.length > 2) {
          const html = renderKatex(chunk.slice(1, -1), false);
          return (
            <span key={`i-${i}`} dangerouslySetInnerHTML={{ __html: html }} />
          );
        }
        return <Fragment key={`p-${i}`}>{renderBold(chunk, String(i))}</Fragment>;
      })}
    </div>
  );
}

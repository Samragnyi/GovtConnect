"use client";

import React from "react";

export function isSafeHttpUrl(raw: string | null | undefined): raw is string {
  if (!raw || typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

interface InlineProps {
  text: string;
  variant?: "default" | "onDark";
}

// Safely tokenizes **bold**, *italic*, `code`, [label](url), and bare http(s) URLs into React elements.
function renderInline(text: string, variant: "default" | "onDark" = "default"): React.ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|https?:\/\/[^\s<>)]+)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `tok-${keyCounter++}`;

    if (token.startsWith("[") && token.includes("](") && token.endsWith(")")) {
      const splitIdx = token.indexOf("](");
      const label = token.slice(1, splitIdx);
      const url = token.slice(splitIdx + 2, -1);
      if (isSafeHttpUrl(url)) {
        nodes.push(
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={
              variant === "onDark"
                ? "underline underline-offset-2 font-medium text-sky-100 hover:text-white break-words"
                : "underline underline-offset-2 font-medium text-[#1D4ED8] hover:text-[#0F2744] break-words"
            }
          >
            {label}
          </a>
        );
      } else {
        nodes.push(label);
      }
    } else if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      nodes.push(
        <strong
          key={key}
          className={
            variant === "onDark"
              ? "font-semibold text-white"
              : "font-semibold text-[#0F2744]"
          }
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      nodes.push(
        <code
          key={key}
          className={
            variant === "onDark"
              ? "rounded bg-white/15 px-1.5 py-0.5 font-mono text-[0.9em] text-white"
              : "rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 font-mono text-[0.88em] text-[#0F2744]"
          }
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (isSafeHttpUrl(token)) {
      // Strip trailing punctuation often attached to URLs in sentences
      const trimmedUrl = token.replace(/[.,;:!?]+$/, "");
      const trailing = token.slice(trimmedUrl.length);
      if (isSafeHttpUrl(trimmedUrl)) {
        nodes.push(
          <React.Fragment key={key}>
            <a
              href={trimmedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={
                variant === "onDark"
                  ? "underline underline-offset-2 font-medium text-sky-100 hover:text-white break-all"
                  : "underline underline-offset-2 font-medium text-[#1D4ED8] hover:text-[#0F2744] break-all"
              }
            >
              {trimmedUrl}
            </a>
            {trailing}
          </React.Fragment>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function AssistantFormattedText({
  text,
  variant = "default",
  className = "",
}: InlineProps & { className?: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Heading lines (## Title)
    const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push(
        <p
          key={`blk-${blockKey++}`}
          className={
            variant === "onDark"
              ? "font-semibold text-white"
              : "font-semibold text-[#0F2744]"
          }
        >
          {renderInline(headingMatch[1], variant)}
        </p>
      );
      i += 1;
      continue;
    }

    // Bullet list block
    if (/^[•\-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? "").trim();
        const m = /^[•\-*]\s+(.+)$/.exec(cur);
        if (!m) break;
        items.push(m[1]);
        i += 1;
      }
      blocks.push(
        <ul key={`blk-${blockKey++}`} className="space-y-1.5 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span
                className={
                  variant === "onDark"
                    ? "mt-2 h-1.5 w-1.5 rounded-full bg-white/80 shrink-0"
                    : "mt-2 h-1.5 w-1.5 rounded-full bg-[#1D4ED8] shrink-0"
                }
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">{renderInline(item, variant)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list block
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: Array<{ num: string; body: string }> = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? "").trim();
        const m = /^(\d+)[.)]\s+(.+)$/.exec(cur);
        if (!m) break;
        items.push({ num: m[1], body: m[2] });
        i += 1;
      }
      blocks.push(
        <ol key={`blk-${blockKey++}`} className="space-y-1.5 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span
                className={
                  variant === "onDark"
                    ? "font-semibold text-white/90 shrink-0"
                    : "font-semibold text-[#1D4ED8] shrink-0"
                }
              >
                {item.num}.
              </span>
              <span className="min-w-0 flex-1">
                {renderInline(item.body, variant)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph (group consecutive non-list, non-empty lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = (lines[i] ?? "").trim();
      if (
        !cur ||
        /^[•\-*]\s+/.test(cur) ||
        /^\d+[.)]\s+/.test(cur) ||
        /^#{1,4}\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    blocks.push(
      <p key={`blk-${blockKey++}`}>
        {paraLines.map((line, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(line, variant)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className={`space-y-2 ${className}`}>{blocks}</div>;
}

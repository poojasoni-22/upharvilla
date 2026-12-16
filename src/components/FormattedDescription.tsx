import React from "react";

type Block =
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "p"; lines: string[] };

const BULLET_RE = /^\s*(?:[-*•])\s+(.*)$/;
const NUMBERED_RE = /^\s*\d+[.)]\s+(.*)$/;

function parseDescription(text: string): Block[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      // Blank line closes the current paragraph so consecutive paragraphs stay separated
      const last = blocks[blocks.length - 1];
      if (last?.type === "p") {
        blocks.push({ type: "p", lines: [] });
      }
      continue;
    }

    const bulletMatch = rawLine.match(BULLET_RE);
    if (bulletMatch) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ul") {
        last.items.push(bulletMatch[1]);
      } else {
        blocks.push({ type: "ul", items: [bulletMatch[1]] });
      }
      continue;
    }

    const numberedMatch = rawLine.match(NUMBERED_RE);
    if (numberedMatch) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ol") {
        last.items.push(numberedMatch[1]);
      } else {
        blocks.push({ type: "ol", items: [numberedMatch[1]] });
      }
      continue;
    }

    const last = blocks[blocks.length - 1];
    if (last?.type === "p") {
      last.lines.push(trimmed);
    } else {
      blocks.push({ type: "p", lines: [trimmed] });
    }
  }

  return blocks.filter((b) => (b.type === "p" ? b.lines.length > 0 : true));
}

export function FormattedDescription({
  text,
  className = "",
}: {
  text?: string | null;
  className?: string;
}) {
  const trimmed = text?.trim();
  if (!trimmed) return null;

  const blocks = parseDescription(trimmed);

  return (
    <div
      className={`space-y-2.5 text-[13px] sm:text-sm text-neutral-700 leading-relaxed break-words ${className}`}
    >
      {blocks.map((block, idx) => {
        if (block.type === "ul") {
          return (
            <ul
              key={idx}
              className="list-disc pl-5 space-y-1.5 marker:text-neutral-400"
            >
              {block.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          );
        }
        if (block.type === "ol") {
          return (
            <ol
              key={idx}
              className="list-decimal pl-5 space-y-1.5 marker:text-neutral-500 marker:font-medium"
            >
              {block.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={idx}>
            {block.lines.map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

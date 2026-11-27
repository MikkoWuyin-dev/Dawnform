import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@heroui/react";

/**
 * Minimal markdown renderer for chat text blocks. Supports fenced code,
 * bullet lists, **bold**, and `inline code` — exactly what the fixtures and
 * the canned responder emit. Not a general-purpose parser.
 */

const CODE_RE = /```(\w*)\n?([\s\S]*?)```/g;
const INLINE_RE = /(\*\*[^*]+\*\*|`[^`]+`)/g;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE_RE).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded-md border border-border/60 bg-surface-tertiary px-1.5 py-0.5 font-mono text-[0.82em] text-foreground/90"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function CodeBlock({ lang, code }: { lang?: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-surface-tertiary">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-1.5">
        <span className="font-mono text-xs uppercase tracking-wider text-muted">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          className="rounded-md p-1 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
        >
          {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 text-xs leading-relaxed">
        <code className="font-mono text-foreground/90">{code}</code>
      </pre>
    </div>
  );
}

function Prose({ text }: { text: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        if (lines.length > 0 && lines.every((l) => l.trimStart().startsWith("- "))) {
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-5">
              {lines.map((line, j) => (
                <li key={j} className="leading-relaxed">
                  {renderInline(line.trimStart().slice(2))}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line leading-relaxed">
            {renderInline(block)}
          </p>
        );
      })}
    </>
  );
}

export function Markdownish({ text, className }: { text: string; className?: string }) {
  const segments: { type: "code" | "prose"; lang?: string; value: string }[] = [];
  let last = 0;
  for (const match of text.matchAll(CODE_RE)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ type: "prose", value: text.slice(last, index) });
    segments.push({ type: "code", lang: match[1], value: match[2].replace(/\n$/, "") });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ type: "prose", value: text.slice(last) });

  return (
    <div className={cn("flex flex-col gap-3 text-sm text-foreground/90", className)}>
      {segments.map((seg, i) =>
        seg.type === "code" ? (
          <CodeBlock key={i} lang={seg.lang} code={seg.value} />
        ) : (
          <Prose key={i} text={seg.value} />
        ),
      )}
    </div>
  );
}

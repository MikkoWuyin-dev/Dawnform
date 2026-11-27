import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileText,
  Globe,
  Link2,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Wrench,
  XCircle,
} from "lucide-react";
import { Button, cn } from "@heroui/react";
import {
  fullTimestamp,
  type ChatBlock,
  type ChatMessage,
} from "../../data/chat";
import {
  regenerate,
  setApprovalDecision,
  setFlash,
  toggleReaction,
} from "../../lib/chat-store";
import { Markdownish } from "./markdown-ish";

const messageText = (message: ChatMessage): string =>
  message.blocks
    .filter((b): b is Extract<ChatBlock, { kind: "text" }> => b.kind === "text")
    .map((b) => b.text)
    .join("\n\n");

/* ------------------------------- blocks -------------------------------- */

function ReasoningBlock({
  seconds,
  steps,
}: {
  seconds: number;
  steps: { title: string; detail: string }[];
}) {
  const [open, setOpen] = useState(true);
  return (
    <details
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="overflow-hidden rounded-xl border border-border/70 bg-surface-secondary/60"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs font-medium text-muted transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
        <span className="flex h-5 shrink-0 items-center justify-center rounded-full bg-accent-soft px-1.5 text-xs font-bold tabular-nums text-accent-soft-foreground">
          {seconds}s
        </span>
        Thought for {seconds}s
        <ChevronDown
          className={cn("ml-auto size-3.5 transition-transform", !open && "-rotate-90")}
        />
      </summary>
      <ol className="flex flex-col gap-2 border-t border-border/60 px-3 py-2.5">
        {steps.map((step, i) => (
          <li key={i} className="flex items-start gap-2.5 text-xs">
            <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-tertiary text-xs font-semibold tabular-nums text-muted">
              {i + 1}
            </span>
            <span>
              <span className="font-semibold text-foreground">{step.title}</span>
              <span className="text-muted"> — {step.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}

function ToolsBlock({
  calls,
}: {
  calls: { id: string; name: string; args: string; result?: string }[];
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/70">
      <div className="flex items-center gap-2 border-b border-border/70 bg-surface-secondary/60 px-3 py-2 text-xs font-medium text-muted">
        <Wrench className="size-3.5" />
        {calls.length} tool call{calls.length === 1 ? "" : "s"}
      </div>
      <div className="divide-y divide-border/60">
        {calls.map((call) => (
          <div key={call.id} className="flex flex-col gap-1.5 px-3 py-2.5">
            <p className="font-mono text-xs font-semibold text-foreground">
              Used tool: <span className="text-accent-text">{call.name}</span>
            </p>
            <pre className="overflow-x-auto rounded-lg bg-surface-tertiary px-2 py-1.5 font-mono text-xs leading-relaxed text-foreground/80">
              {call.args}
            </pre>
            {call.result && (
              <pre className="overflow-x-auto rounded-lg border border-border/60 px-2 py-1.5 font-mono text-xs leading-relaxed text-muted">
                {call.result}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ApprovalBlock({
  conversationId,
  messageId,
  block,
}: {
  conversationId: string;
  messageId: string;
  block: Extract<ChatBlock, { kind: "approval" }>;
}) {
  if (block.decision) {
    const approved = block.decision === "approved";
    const Icon = approved ? CheckCircle2 : XCircle;
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium",
          approved
            ? "border-success/30 bg-success-soft text-success-soft-foreground"
            : "border-danger/30 bg-danger-soft text-danger-soft-foreground",
        )}
      >
        <Icon className="size-4" />
        {approved ? "Approved" : "Rejected"} — {block.tool} will
        {approved ? " run with these arguments" : " not run"}.
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-warning/40">
      <div className="flex items-center gap-2 border-b border-warning/30 bg-warning-soft px-3 py-2 text-xs font-semibold text-warning-soft-foreground">
        <Wrench className="size-3.5" />
        Approval needed: {block.tool}
      </div>
      <div className="flex flex-col gap-2.5 bg-surface px-3 py-2.5">
        <pre className="overflow-x-auto rounded-lg bg-surface-tertiary px-2 py-1.5 font-mono text-xs leading-relaxed text-foreground/80">
          {block.args}
        </pre>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="text-danger"
            onPress={() => setApprovalDecision(conversationId, messageId, block.id, "rejected")}
          >
            Reject
          </Button>
          <Button
            size="sm"
            variant="primary"
            className="ml-auto"
            onPress={() => setApprovalDecision(conversationId, messageId, block.id, "approved")}
          >
            <Check className="size-4" />
            Approve
          </Button>
        </div>
      </div>
    </div>
  );
}

function MediaBlock({ block }: { block: Extract<ChatBlock, { kind: "media" }> }) {
  return (
    <figure className="flex max-w-md flex-col gap-1.5">
      <a href={block.src} target="_blank" rel="noreferrer" className="block">
        <img
          src={block.src}
          alt={block.alt}
          className="w-full rounded-xl border border-border/70 transition-shadow hover:shadow-lg"
        />
      </a>
      {block.caption && <figcaption className="text-xs text-muted">{block.caption}</figcaption>}
    </figure>
  );
}

function AttachmentBlock({ block }: { block: Extract<ChatBlock, { kind: "attachment" }> }) {
  return (
    <span className="inline-flex max-w-64 items-center gap-2 rounded-lg border border-border/70 bg-surface-secondary px-2.5 py-1.5 text-xs">
      <FileText className="size-3.5 shrink-0 text-muted" strokeWidth={1.8} />
      <span className="truncate">{block.name}</span>
      <span className="tabular-nums text-muted">{block.size}</span>
    </span>
  );
}

function SourcesBlock({ block }: { block: Extract<ChatBlock, { kind: "sources" }> }) {
  const domain = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  };
  return (
    <div className="overflow-hidden rounded-xl border border-border/70">
      <div className="flex items-center gap-2 border-b border-border/70 bg-surface-secondary/60 px-3 py-2 text-xs font-medium text-muted">
        <Globe className="size-3.5" />
        {block.sources.length} sources
      </div>
      <ul className="flex flex-col divide-y divide-border/60">
        {block.sources.map((source, i) => (
          <li key={source.id}>
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="relative flex items-center gap-2.5 px-3 py-2 text-xs transition-colors hover:bg-surface-secondary/60"
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-accent-soft text-xs font-bold text-accent-soft-foreground">
                {source.title.charAt(0).toUpperCase()}
              </span>
              <span className="truncate font-medium text-foreground">{source.title}</span>
              <span className="ml-auto flex shrink-0 items-center gap-1 text-muted">
                {domain(source.url)}
                <Link2 className="size-3" />
              </span>
              <span className="sr-only">Source {i + 1}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActionsBlock({
  conversationId,
  message,
}: {
  conversationId: string;
  message: ChatMessage;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(messageText(message));
      setFlash("Copied to clipboard");
    } catch {
      setFlash("Couldn’t copy — clipboard unavailable");
    }
  };
  return (
    <div className="flex items-center gap-0.5 border-t border-border/60 pt-2">
      <Button isIconOnly size="sm" variant="ghost" aria-label="Copy answer" onPress={copy}>
        <Copy className="size-3.5" strokeWidth={1.8} />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label="Good response"
        aria-pressed={message.liked === "up"}
        onPress={() => toggleReaction(conversationId, message.id, "up")}
      >
        <ThumbsUp
          className={cn("size-3.5", message.liked === "up" && "fill-accent text-accent-text")}
          strokeWidth={1.8}
        />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label="Bad response"
        aria-pressed={message.liked === "down"}
        onPress={() => toggleReaction(conversationId, message.id, "down")}
      >
        <ThumbsDown
          className={cn("size-3.5", message.liked === "down" && "fill-danger text-danger")}
          strokeWidth={1.8}
        />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label="Regenerate answer"
        onPress={() => regenerate(conversationId)}
      >
        <RefreshCw className="size-3.5" strokeWidth={1.8} />
      </Button>
    </div>
  );
}

/* ------------------------------ message -------------------------------- */

export function ChatMessageView({
  conversationId,
  message,
}: {
  conversationId: string;
  message: ChatMessage;
}) {
  if (message.role === "user") {
    const text = messageText(message);
    const userAttachments = message.blocks.filter(
      (b): b is Extract<ChatBlock, { kind: "attachment" }> => b.kind === "attachment",
    );
    return (
      <div className="flex justify-end" title={fullTimestamp(message.timestamp)}>
        <div className="flex max-w-[85%] flex-col items-end gap-1.5 sm:max-w-[75%]">
          {text && (
            <div className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-surface-secondary px-4 py-2.5 text-sm leading-relaxed text-foreground">
              {text}
            </div>
          )}
          {userAttachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {userAttachments.map((a) => (
                <AttachmentBlock key={a.id} block={a} />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5" title={fullTimestamp(message.timestamp)}>
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Sparkles className="size-4" strokeWidth={1.8} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-muted">AI</span>
        {message.blocks.map((block) => {
          switch (block.kind) {
            case "text":
              return <Markdownish key={block.id} text={block.text} />;
            case "reasoning":
              return <ReasoningBlock key={block.id} seconds={block.seconds} steps={block.steps} />;
            case "tools":
              return <ToolsBlock key={block.id} calls={block.calls} />;
            case "approval":
              return (
                <ApprovalBlock
                  key={block.id}
                  conversationId={conversationId}
                  messageId={message.id}
                  block={block}
                />
              );
            case "media":
              return <MediaBlock key={block.id} block={block} />;
            case "attachment":
              return <AttachmentBlock key={block.id} block={block} />;
            case "sources":
              return <SourcesBlock key={block.id} block={block} />;
            case "actions":
              return <ActionsBlock key={block.id} conversationId={conversationId} message={message} />;
            default:
              return null;
          }
        })}
      </div>
    </div>
  );
}

export function ThinkingRow() {
  return (
    <div className="flex items-start gap-2.5" aria-live="polite">
      <span className="mt-0.5 flex size-7 shrink-0 animate-pulse items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Sparkles className="size-4" strokeWidth={1.8} />
      </span>
      <div className="flex flex-1 flex-col gap-2 pt-1">
        <span className="text-xs text-muted">Thinking…</span>
        {[0.9, 0.7, 0.5].map((scale, i) => (
          <div
            key={i}
            className="h-3 animate-pulse rounded bg-surface-tertiary"
            style={{ width: `${scale * 100}%`, maxWidth: "28rem", animationDelay: `${i * 140}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

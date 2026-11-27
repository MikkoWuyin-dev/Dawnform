import { useRef, useState } from "react";
import { Check, ChevronDown, FileText, Paperclip, Send, X } from "lucide-react";
import { Button, Dropdown, cn } from "@heroui/react";
import {
  MODEL_OPTIONS,
  type ModelId,
} from "../../data/chat";
import {
  selectModel,
  sendPrompt,
  useChatState,
  type AttachmentInput,
} from "../../lib/chat-store";

export function PromptInput({ conversationId }: { conversationId: string }) {
  const { model, streamingId } = useChatState();
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentInput[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const streaming = streamingId === conversationId;

  const modelLabel = MODEL_OPTIONS.find((m) => m.id === model)?.label ?? model;

  const submit = () => {
    if (streaming) return;
    if (!text.trim() && attachments.length === 0) return;
    sendPrompt(conversationId, text, attachments);
    setText("");
    setAttachments([]);
  };

  return (
    <div className="shrink-0 border-t border-border/70 bg-surface px-3 pb-2.5 pt-3 sm:px-5">
      <div
        className={cn(
          "mx-auto flex w-full max-w-3xl flex-col rounded-2xl border border-border bg-field transition-shadow",
          "focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20",
        )}
      >
        {/* attachments */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            {attachments.map((att, i) => (
              <span
                key={`${att.name}-${i}`}
                className="inline-flex max-w-48 items-center gap-2 rounded-lg border border-border/70 bg-surface-secondary py-1 pl-2 pr-1 text-xs"
              >
                <FileText className="size-3.5 shrink-0 text-muted" strokeWidth={1.8} />
                <span className="truncate">{att.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${att.name}`}
                  onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                  className="rounded p-0.5 text-muted transition-colors hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* textarea */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder="Ask anything — Enter to send, Shift+Enter for a new line"
          aria-label="Message"
          className="max-h-48 min-h-14 w-full resize-y bg-transparent px-4 pt-3 text-sm leading-relaxed outline-none placeholder:text-field-placeholder"
        />

        {/* action row */}
        <div className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-1.5">
          <button
            type="button"
            aria-label="Attach file"
            onClick={() => fileRef.current?.click()}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
          >
            <Paperclip className="size-4" strokeWidth={1.8} />
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            aria-hidden
            tabIndex={-1}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              setAttachments((prev) => [...prev, ...files.map((f) => ({ name: f.name, size: f.size }))]);
              e.target.value = "";
            }}
          />

          {/* model picker */}
          <Dropdown>
            <Dropdown.Trigger className="inline-flex max-w-40 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs text-muted transition-colors outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent/30 data-[expanded]:bg-surface-secondary">
              <span className="truncate">{modelLabel}</span>
              <ChevronDown className="size-3.5 shrink-0" />
            </Dropdown.Trigger>
            <Dropdown.Popover placement="top start">
              <Dropdown.Menu
                aria-label="Model"
                onAction={(key) => selectModel(String(key) as ModelId)}
              >
                {MODEL_OPTIONS.map((option) => (
                  <Dropdown.Item key={option.id} id={option.id}>
                    <span className="flex w-full items-center gap-2 text-sm">
                      {option.label}
                      {option.id === model && <Check className="ml-auto size-3.5 text-accent-text" />}
                    </span>
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>

          <Button
            isIconOnly
            size="sm"
            variant="primary"
            aria-label={streaming ? "Assistant is thinking" : "Send message"}
            className="ml-auto"
            isDisabled={streaming || (!text.trim() && attachments.length === 0)}
            onPress={submit}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </div>

      <p className="mx-auto mt-1.5 max-w-3xl text-center text-xs leading-snug text-muted">
        AI can make mistakes. Check important info. Mock model — replies are generated locally,
        nothing is sent anywhere.
      </p>
    </div>
  );
}

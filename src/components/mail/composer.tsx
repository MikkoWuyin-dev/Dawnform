import { useRef, useState } from "react";
import { FileText, Paperclip, Save, Send, Trash2, X } from "lucide-react";
import { Button } from "@heroui/react";
import { Sheet } from "../sheet";
import {
  addComposerAttachment,
  closeComposer,
  deleteThreadForever,
  removeComposerAttachment,
  saveDraft,
  sendMessage,
  setFlash,
  useMailState,
} from "../../lib/mail-store";

const TITLES = { new: "New message", reply: "Reply", forward: "Forward", draft: "Edit draft" } as const;

export function Composer() {
  const { composer } = useMailState();
  const [to, setTo] = useState(composer.to);
  const [cc, setCc] = useState(composer.cc);
  const [bcc, setBcc] = useState(composer.bcc);
  const [subject, setSubject] = useState(composer.subject);
  const [body, setBody] = useState(composer.body);
  const [ccOpen, setCcOpen] = useState(Boolean(composer.cc));
  const [bccOpen, setBccOpen] = useState(Boolean(composer.bcc));
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Reset every field whenever a compose surface is freshly opened —
  // adjusting state during render (React's documented pattern), not in an effect.
  const [lastKey, setLastKey] = useState(composer.defaultsKey);
  if (composer.defaultsKey !== lastKey) {
    setLastKey(composer.defaultsKey);
    setTo(composer.to);
    setCc(composer.cc);
    setBcc(composer.bcc);
    setSubject(composer.subject);
    setBody(composer.body);
    setCcOpen(Boolean(composer.cc));
    setBccOpen(Boolean(composer.bcc));
    setError(null);
  }

  const fields = { to, cc, bcc, subject, body };

  const submit = () => {
    const recipients = to.split(",").map((r) => r.trim()).filter(Boolean);
    if (recipients.length === 0) {
      setError("Add at least one recipient.");
      return;
    }
    if (recipients.some((r) => !r.includes("@"))) {
      setError("Every recipient needs an email address.");
      return;
    }
    setError(null);
    sendMessage(fields);
  };

  const handleSaveDraft = () => {
    setError(null);
    saveDraft(fields);
  };

  const deleteDraft = () => {
    if (composer.draftId) deleteThreadForever(composer.draftId);
    setFlash("Draft deleted");
    closeComposer();
  };

  return (
    <Sheet
      open={composer.open}
      onOpenChange={(open) => {
        if (!open) closeComposer();
      }}
      title={TITLES[composer.mode]}
      description="Mock send — nothing leaves this device."
      side="auto"
      snapPoints={[0.62, 0.94]}
      initialSnap={1}
      footer={
        <div className="flex items-center gap-2">
          {composer.mode === "draft" && composer.draftId && (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Delete draft"
              onPress={deleteDraft}
            >
              <Trash2 className="size-4 text-danger" />
            </Button>
          )}
          <Button size="sm" variant="secondary" className="ml-auto" onPress={handleSaveDraft}>
            <Save className="size-4" />
            Save draft
          </Button>
          <Button size="sm" variant="primary" onPress={submit}>
            <Send className="size-4" />
            Send
          </Button>
        </div>
      }
    >
      <div className="flex flex-col">
        {/* To */}
        <div className="flex items-center gap-2 border-b border-border/60 px-1 py-2">
          <span className="w-14 shrink-0 text-xs font-medium text-muted">To</span>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="name@example.com, other@example.com"
            aria-label="Recipients"
            autoComplete="off"
            className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
          />
          {!ccOpen && (
            <button
              type="button"
              onClick={() => setCcOpen(true)}
              className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
            >
              Cc
            </button>
          )}
          {!bccOpen && (
            <button
              type="button"
              onClick={() => setBccOpen(true)}
              className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
            >
              Bcc
            </button>
          )}
        </div>

        {/* Cc */}
        {ccOpen && (
          <div className="flex items-center gap-2 border-b border-border/60 px-1 py-2">
            <span className="w-14 shrink-0 text-xs font-medium text-muted">Cc</span>
            <input
              value={cc}
              onChange={(e) => setCc(e.target.value)}
              placeholder="name@example.com"
              aria-label="Cc recipients"
              autoComplete="off"
              className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
            />
            <button
              type="button"
              aria-label="Remove Cc field"
              onClick={() => {
                setCc("");
                setCcOpen(false);
              }}
              className="shrink-0 rounded p-0.5 text-muted transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Bcc */}
        {bccOpen && (
          <div className="flex items-center gap-2 border-b border-border/60 px-1 py-2">
            <span className="w-14 shrink-0 text-xs font-medium text-muted">Bcc</span>
            <input
              value={bcc}
              onChange={(e) => setBcc(e.target.value)}
              placeholder="name@example.com"
              aria-label="Bcc recipients"
              autoComplete="off"
              className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
            />
            <button
              type="button"
              aria-label="Remove Bcc field"
              onClick={() => {
                setBcc("");
                setBccOpen(false);
              }}
              className="shrink-0 rounded p-0.5 text-muted transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Subject */}
        <div className="flex items-center gap-2 border-b border-border/60 px-1 py-2">
          <span className="w-14 shrink-0 text-xs font-medium text-muted">Subject</span>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="What’s this about?"
            aria-label="Subject"
            autoComplete="off"
            className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-field-placeholder"
          />
        </div>

        {/* Body */}
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your message…"
          aria-label="Message body"
          className="min-h-44 w-full resize-y bg-transparent px-1 py-3 text-sm leading-relaxed outline-none placeholder:text-field-placeholder"
        />

        {/* Attachments */}
        <div className="mt-1 flex flex-col gap-2">
          {composer.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {composer.attachments.map((att) => (
                <span
                  key={att.id}
                  className="inline-flex max-w-56 items-center gap-2 rounded-lg border border-border/70 bg-surface-secondary py-1.5 pl-2.5 pr-1.5 text-xs"
                >
                  <FileText className="size-3.5 shrink-0 text-muted" strokeWidth={1.8} />
                  <span className="truncate">{att.name}</span>
                  <span className="tabular-nums text-muted">{att.size}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() => removeComposerAttachment(att.id)}
                    className="rounded-md p-0.5 text-muted transition-colors hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <Paperclip className="size-3.5" />
              Attach file
            </button>
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              aria-hidden
              tabIndex={-1}
              onChange={(e) => {
                for (const file of Array.from(e.target.files ?? [])) {
                  addComposerAttachment({ name: file.name, size: file.size });
                }
                e.target.value = "";
              }}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

import { Compass, Library, SquarePen, Trash2, Undo2 } from "lucide-react";
import { Button, cn } from "@heroui/react";
import { NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  conversationLastActivity,
  conversationSnippet,
  listTimestamp,
} from "../../data/chat";
import {
  createEmptyConversation,
  deleteConversation,
  resetChats,
  restoreConversation,
  useChatState,
  type DeletedConversation,
} from "../../lib/chat-store";
import { pushToast } from "../../lib/toast-store";
import { Sheet } from "../../components/sheet";

export function ConversationRail({
  activeThreadId,
  onNavigate,
}: {
  activeThreadId?: string;
  /** Called after any navigation — used to close the mobile sheet. */
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const { conversations, streamingId } = useChatState();
  const sorted = [...conversations].sort((a, b) =>
    conversationLastActivity(b).localeCompare(conversationLastActivity(a)),
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  /** Snapshot of the thread just deleted, so "Undo" can re-insert the real thing. */
  const [deletedConversation, setDeletedConversation] = useState<DeletedConversation | null>(
    null,
  );

  useEffect(() => {
    if (!deletedConversation) return;
    const timer = window.setTimeout(() => setDeletedConversation(null), 5000);
    return () => window.clearTimeout(timer);
  }, [deletedConversation]);

  const startNewChat = () => {
    const id = createEmptyConversation();
    navigate(`/chat/${id}`);
    onNavigate?.();
  };

  return (
    <div className="flex h-full flex-col gap-4 p-2">
      <Button variant="primary" className="justify-start gap-2" onPress={startNewChat}>
        <SquarePen className="size-4" />
        New chat
      </Button>

      <nav aria-label="Conversations" className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
          <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted">
            Chats
          </p>
          {sorted.map((conversation) => {
            const isActive = conversation.id === activeThreadId;
            const streaming = conversation.id === streamingId;
            return (
              <div key={conversation.id} className="group relative">
                <NavLink
                  to={`/chat/${conversation.id}`}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "block rounded-xl px-3 py-2 pr-9 transition-colors",
                    isActive
                      ? "bg-surface-secondary"
                      : "hover:bg-surface-secondary/60",
                  )}
                >
                  <span className="flex items-baseline gap-2">
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {conversation.title}
                    </span>
                    {streaming && (
                      <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-accent" aria-label="Thinking" />
                    )}
                    <time className="ml-auto shrink-0 text-xs tabular-nums text-muted">
                      {listTimestamp(conversationLastActivity(conversation))}
                    </time>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {conversationSnippet(conversation)}
                  </span>
                </NavLink>
                <button
                  type="button"
                  aria-label={`Delete ${conversation.title}`}
                  onClick={() => setDeleteConfirmId(conversation.id)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted opacity-0 transition-all hover:bg-surface-tertiary hover:text-danger focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" strokeWidth={1.8} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-0.5 border-t border-border/60 pt-3">
          <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted">
            Browse
          </p>
          {[
            { to: "/chat/library", label: "Library", icon: Library },
            { to: "/chat/explore", label: "Explore", icon: Compass },
          ].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-surface-secondary font-medium text-foreground"
                    : "text-muted hover:bg-surface-secondary/60 hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn("size-4", isActive && "text-accent-text")} strokeWidth={1.9} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="px-3 text-xs leading-relaxed text-muted">
        <p>Mock workspace — nothing is sent to any backend.</p>
        <button
          type="button"
          onClick={() => {
            resetChats();
            onNavigate?.();
          }}
          className="mt-1 font-medium text-muted underline underline-offset-2 transition-colors hover:text-foreground"
        >
          Reset demo data
        </button>
      </div>

      {deletedConversation && (
        <div
          className="pointer-events-none fixed bottom-4 left-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-lg"
          >
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-foreground">
                “{deletedConversation.conversation.title}” deleted
              </div>
              <div className="mt-0.5 text-xs text-muted">
                Undo within 5 seconds
              </div>
            </div>
            <button
              type="button"
              aria-label={`Undo deleting ${deletedConversation.conversation.title}`}
              onClick={() => {
                const restored = deletedConversation.conversation;
                restoreConversation(deletedConversation);
                setDeletedConversation(null);
                navigate(`/chat/${restored.id}`);
                pushToast({
                  title: "Conversation restored",
                  description: `${restored.messages.length} messages, back in the same place.`,
                  variant: "success",
                });
              }}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-accent-text hover:bg-accent-soft hover:text-accent-soft-foreground"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <Sheet
          open={deleteConfirmId !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteConfirmId(null);
          }}
          title="Delete conversation?"
          description={
            "Delete “" +
            (sorted.find((c) => c.id === deleteConfirmId)?.title ?? "this conversation") +
            "”? This cannot be undone."
          }
        >
        <div className="flex flex-col gap-4">
          <Button
            size="sm"
            variant="ghost"
            onPress={() => setDeleteConfirmId(null)}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            onPress={() => {
              const id = deleteConfirmId;
              if (!id) return;
              const snapshot = deleteConversation(id);
              if (snapshot) setDeletedConversation(snapshot);
              setDeleteConfirmId(null);
              if (id === activeThreadId) navigate("/chat/library");
              pushToast({
                title: "Conversation deleted",
                description: snapshot
                  ? `“${snapshot.conversation.title}” — Undo is available for 5 seconds.`
                  : undefined,
                variant: "success",
              });
            }}
          >
            Delete
          </Button>
        </div>
      </Sheet>
      )}
    </div>
  );
}

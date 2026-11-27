import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  PanelLeft,
  Compass,
  Library,
  MessagesSquare,
  Sparkles,
} from "lucide-react";
import { Button, Chip } from "@heroui/react";
import { Sheet } from "../components/sheet";
import { ConversationRail } from "../components/ai/conversation-rail";
import { ChatMessageView, ThinkingRow } from "../components/ai/chat-message";
import { PromptInput } from "../components/ai/prompt-input";
import { exploreSections, libraryItems } from "../data/chat";
import {
  createSeededConversation,
  sendPrompt,
  useChatState,
} from "../lib/chat-store";

const suggestions = exploreSections.flatMap((s) => s.prompts).slice(0, 3);

export default function ChatPage({ view }: { view?: "library" | "explore" }) {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const { conversations, streamingId, flash } = useChatState();
  const [railOpen, setRailOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConversation = threadId
    ? conversations.find((c) => c.id === threadId)
    : undefined;
  const isStreaming = streamingId !== null && streamingId === threadId;
  const messageCount = activeConversation?.messages.length ?? 0;

  // Keep the thread pinned to the latest message.
  useEffect(() => {
    if (!threadId) return;
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight });
  }, [messageCount, isStreaming, threadId]);

  return (
    <div>
      <div className="card-surface flex h-[calc(100dvh-7rem)] min-h-[320px] overflow-hidden rounded-2xl border border-border/70 bg-surface sm:h-[calc(100dvh-8rem)]">
        {/* conversation rail — desktop */}
        <aside aria-label="Conversations" className="hidden w-64 shrink-0 flex-col border-r border-border/70 xl:flex">
          <ConversationRail activeThreadId={threadId} />
        </aside>

        {/* content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* header */}
          <div className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2 sm:px-4">
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Open conversations"
              className="xl:hidden"
              onPress={() => setRailOpen(true)}
            >
              <PanelLeft className="size-4" />
            </Button>
            {view === "library" ? (
              <>
                <Library className="size-4 text-accent-text" strokeWidth={1.9} />
                <h2 className="text-sm font-semibold tracking-tight">Library</h2>
                <span className="text-xs tabular-nums text-muted">{libraryItems.length} saved</span>
              </>
            ) : view === "explore" ? (
              <>
                <Compass className="size-4 text-accent-text" strokeWidth={1.9} />
                <h2 className="text-sm font-semibold tracking-tight">Explore</h2>
                <span className="text-xs text-muted">Starter prompts</span>
              </>
            ) : activeConversation ? (
              <>
                <MessagesSquare className="size-4 shrink-0 text-accent-text" strokeWidth={1.9} />
                <h2 className="truncate text-sm font-semibold tracking-tight">
                  {activeConversation.title}
                </h2>
                <Chip size="sm" variant="soft" className="hidden shrink-0 sm:inline-flex">
                  {activeConversation.category}
                </Chip>
                {isStreaming && (
                  <span
                    className="size-2 shrink-0 animate-pulse rounded-full bg-accent"
                    aria-label="Assistant is thinking"
                  />
                )}
              </>
            ) : (
              <h2 className="text-sm font-semibold tracking-tight">Chat</h2>
            )}
          </div>

          {view === "library" ? (
            /* ------------------------------ library ------------------------------ */
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              <p className="max-w-lg text-xs leading-relaxed text-muted">
                Saved prompts and reusable setups — open one to pick the thread back up.
              </p>
              <div className="mt-4 grid gap-3 pb-6 sm:grid-cols-2 2xl:grid-cols-3">
                {libraryItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/chat/${item.conversationId}`)}
                    className="card-surface flex flex-col gap-2 rounded-2xl border border-border/70 bg-surface p-4 text-left transition-shadow hover:shadow-md"
                  >
                    <span className="flex items-center justify-between gap-2 text-xs uppercase tracking-wider text-muted">
                      <span className="font-semibold text-accent-text">{item.category}</span>
                      <span>{item.updated}</span>
                    </span>
                    <span className="text-sm font-semibold leading-snug tracking-tight">
                      {item.title}
                    </span>
                    <span className="line-clamp-3 text-xs leading-relaxed text-muted">
                      {item.description}
                    </span>
                    <span className="mt-auto pt-1">
                      <span className="rounded-md bg-surface-secondary px-1.5 py-0.5 text-xs font-medium text-muted">
                        {item.tag}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : view === "explore" ? (
            /* ------------------------------ explore ------------------------------ */
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              <p className="max-w-lg text-xs leading-relaxed text-muted">
                Starter prompts for everyday work. Pick one to open a fresh, fully local
                conversation — nothing is sent to any backend.
              </p>
              <div className="mt-5 flex max-w-3xl flex-col gap-6 pb-6">
                {exploreSections.map((section) => (
                  <section key={section.id}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      {section.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">{section.description}</p>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {section.prompts.map((prompt) => (
                        <li key={prompt.id}>
                          <button
                            type="button"
                            onClick={() => {
                              const id = createSeededConversation(prompt.title, prompt.prompt);
                              navigate(`/chat/${id}`);
                            }}
                            className="group flex w-full items-start gap-3 rounded-2xl border border-border/70 bg-surface p-3.5 text-left transition-shadow hover:shadow-md"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-foreground">
                                {prompt.title}
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                                {prompt.subtitle}
                              </span>
                            </span>
                            <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-text" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          ) : threadId && !activeConversation ? (
            /* ---------------------------- not found ---------------------------- */
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
              <MessagesSquare className="size-7 text-muted" strokeWidth={1.5} />
              <p className="text-sm font-semibold">Conversation not found</p>
              <p className="max-w-64 text-xs leading-relaxed text-muted">
                It may have been deleted. Your conversations live in this browser only.
              </p>
              <Button size="sm" variant="secondary" onPress={() => navigate("/chat/library")}>
                Go to Library
              </Button>
            </div>
          ) : activeConversation ? (
            /* ---------------------------- conversation ---------------------------- */
            <>
              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
                <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-5 sm:px-6">
                  {activeConversation.messages.map((message) => (
                    <ChatMessageView
                      key={message.id}
                      conversationId={activeConversation.id}
                      message={message}
                    />
                  ))}
                  {isStreaming && <ThinkingRow />}

                  {activeConversation.messages.length === 0 && !isStreaming && (
                    <div className="flex flex-col items-center gap-4 py-10 text-center">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft">
                        <Sparkles className="size-6 text-accent-text" strokeWidth={1.6} />
                      </span>
                      <div>
                        <p className="text-base font-semibold tracking-tight">Where should we start?</p>
                        <p className="mt-1 text-xs text-muted">Pick a prompt or write your own below.</p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        {suggestions.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => sendPrompt(activeConversation.id, s.prompt)}
                            className="rounded-full border border-border/80 bg-surface-secondary px-3 py-1.5 text-xs font-medium text-foreground/85 transition-colors hover:border-accent hover:text-accent-text"
                          >
                            {s.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <PromptInput conversationId={activeConversation.id} />
            </>
          ) : (
            <Navigate to="/chat/assistant-showcase" replace />
          )}
        </div>
      </div>

      {/* conversations sheet under xl */}
      <Sheet open={railOpen} onOpenChange={setRailOpen} side="left" title="Conversations">
        <ConversationRail
          activeThreadId={threadId}
          onNavigate={() => setRailOpen(false)}
        />
      </Sheet>

      {/* flash snackbar */}
      {flash && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[45] -translate-x-1/2 rounded-xl border border-border bg-overlay px-4 py-2 text-sm font-medium text-foreground shadow-lg"
        >
          {flash}
        </div>
      )}
    </div>
  );
}

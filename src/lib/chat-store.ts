/*
 * In-memory chat mailbox with localStorage persistence — same pattern as the
 * mail store: a module-level external store (useSyncExternalStore) shared by
 * the sidebar, command palette, and the Chat page. No backend exists; the
 * "model" is a deterministic local mock so every control is real, nothing
 * leaves the device, and reloads keep user deltas. `Reset demo data` restores
 * the fixture conversations.
 */
import { useSyncExternalStore } from "react";
import {
  DEFAULT_MODEL,
  initialConversations,
  type ChatBlock,
  type ChatConversation,
  type ChatMessage,
  type ModelId,
} from "../data/chat";

const STORAGE_KEY = "dawnform-chat-v2";

export type ChatState = {
  conversations: ChatConversation[];
  model: ModelId;
  /** Conversation id currently showing the thinking state, if any. */
  streamingId: string | null;
  flash: string | null;
};

type PersistedChat = { v: 1; conversations: ChatConversation[]; model: ModelId };

const loadPersisted = (): PersistedChat | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedChat;
    if (parsed?.v === 1 && Array.isArray(parsed.conversations) && parsed.conversations.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const persist = (s: ChatState) => {
  if (typeof window === "undefined") return;
  try {
    const payload: PersistedChat = { v: 1, conversations: s.conversations, model: s.model };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* quota or privacy mode — in-memory still works */
  }
};

const persisted = loadPersisted();
let state: ChatState = {
  conversations: persisted?.conversations ?? initialConversations,
  model: persisted?.model ?? DEFAULT_MODEL,
  streamingId: null,
  flash: null,
};

const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};
const setState = (fn: (s: ChatState) => ChatState) => {
  const before = state.conversations;
  state = fn(state);
  if (state.conversations !== before) persist(state);
  emit();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => state;

export function useChatState(): ChatState {
  return useSyncExternalStore(subscribe, getSnapshot);
}

/* ------------------------------ flash --------------------------------- */

let flashTimer: ReturnType<typeof setTimeout> | null = null;

export function setFlash(message: string | null) {
  if (flashTimer) {
    clearTimeout(flashTimer);
    flashTimer = null;
  }
  setState((s) => ({ ...s, flash: message }));
  if (message) {
    flashTimer = setTimeout(() => {
      flashTimer = null;
      setState((s) => ({ ...s, flash: null }));
    }, 2600);
  }
}

/* ------------------------- canned reply engine ------------------------- */

const hashString = (input: string): number => {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const truncate = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);

const BULLET_POOLS = [
  [
    "Start with the outcome you want the reader to act on, then cut everything that doesn't serve it.",
    "Name the trade-off explicitly — decision-makers forgive constraints, they distrust silence.",
    "End with a single, obvious next step and a date attached to it.",
  ],
  [
    "Anchor to the smallest shippable slice and say what is deliberately out of scope.",
    "Bring one number that would change the decision if it moved.",
    "Write the rollback plan before you write the announcement.",
  ],
  [
    "Prefer the version that survives a Friday deploy over the one that wins a demo.",
    "Surface the risk first, the plan second — never bury the risk in paragraph three.",
    "If it can be a checklist, make it a checklist.",
  ],
];

const CANNED_SOURCES = [
  { id: "canned-src-1", title: "HeroUI v3 docs", url: "https://heroui.com/docs" },
  { id: "canned-src-2", title: "Tailwind CSS", url: "https://tailwindcss.com" },
  { id: "canned-src-3", title: "HeroUI", url: "https://heroui.com" },
];

let blockCounter = 0;
const blockId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(blockCounter += 1)}`;

function cannedAssistantBlocks(prompt: string, variant: number): ChatBlock[] {
  const h = hashString(`${prompt}::${variant}`);
  const pool = BULLET_POOLS[h % BULLET_POOLS.length];
  const pick = (offset: number) => pool[(h + offset * 7) % pool.length];
  const bullets = [...new Set([pick(0), pick(1), pick(2)])].slice(0, 3);
  return [
    {
      id: blockId("text"),
      kind: "text",
      text: `Here's my take on “${truncate(prompt.replace(/\s+/g, " ").trim(), 80)}”:`,
    },
    {
      id: blockId("text"),
      kind: "text",
      text: bullets.map((b) => `- ${b}`).join("\n"),
    },
    {
      id: blockId("sources"),
      kind: "sources",
      sources: CANNED_SOURCES.slice(0, 2 + (h % 2)).map((s) => ({ ...s, id: blockId("src") })),
    },
    { id: blockId("actions"), kind: "actions" },
  ];
}

export type AttachmentInput = { name: string; size: number };

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const userMessage = (text: string, attachments: AttachmentInput[] = []): ChatMessage => ({
  id: blockId("msg"),
  role: "user",
  timestamp: new Date().toISOString(),
  blocks: [
    ...(text ? [{ id: blockId("text"), kind: "text" as const, text }] : []),
    ...attachments.map((a) => ({
      id: blockId("att"),
      kind: "attachment" as const,
      name: a.name,
      size: formatBytes(a.size),
    })),
  ],
});

const assistantMessage = (prompt: string, variant: number): ChatMessage => ({
  id: blockId("msg"),
  role: "assistant",
  timestamp: new Date().toISOString(),
  blocks: cannedAssistantBlocks(prompt, variant),
  liked: null,
});

const lastUserText = (conversation: ChatConversation): string => {
  for (let i = conversation.messages.length - 1; i >= 0; i -= 1) {
    const m = conversation.messages[i];
    if (m.role !== "user") continue;
    const text = m.blocks
      .filter((b): b is Extract<ChatBlock, { kind: "text" }> => b.kind === "text")
      .map((b) => b.text)
      .join(" ")
      .trim();
    if (text) return text;
  }
  return "your question";
};

let streamTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleAssistantReply(conversationId: string, prompt: string, variant: number) {
  if (streamTimer) clearTimeout(streamTimer);
  streamTimer = setTimeout(() => {
    streamTimer = null;
    setState((s) => ({
      ...s,
      streamingId: null,
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, assistantMessage(prompt, variant)] }
          : c,
      ),
    }));
  }, 1500);
}

/* ------------------------------- actions ------------------------------- */

export function sendPrompt(conversationId: string, rawText: string, attachments: AttachmentInput[] = []) {
  const text = rawText.trim();
  if (!text && attachments.length === 0) return;
  setState((s) => ({
    ...s,
    streamingId: conversationId,
    conversations: s.conversations.map((c) =>
      c.id === conversationId ? { ...c, messages: [...c.messages, userMessage(text, attachments)] } : c,
    ),
  }));
  scheduleAssistantReply(conversationId, text || "this attachment", hashString(text) % 997);
}

export function regenerate(conversationId: string) {
  const target = state.conversations.find((c) => c.id === conversationId);
  if (!target || state.streamingId === conversationId) return;
  const prompt = lastUserText(target);
  // Drop the trailing assistant message so the regenerated answer lands in its place.
  setState((s) => ({
    ...s,
    streamingId: conversationId,
    conversations: s.conversations.map((c) => {
      if (c.id !== conversationId) return c;
      const messages = [...c.messages];
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i].role === "assistant") {
          messages.splice(i, 1);
          break;
        }
      }
      return { ...c, messages };
    }),
  }));
  scheduleAssistantReply(conversationId, prompt, Math.floor(Math.random() * 1000));
}

export function setApprovalDecision(
  conversationId: string,
  messageId: string,
  blockIdToUpdate: string,
  decision: "approved" | "rejected",
) {
  setState((s) => ({
    ...s,
    conversations: s.conversations.map((c) =>
      c.id !== conversationId
        ? c
        : {
            ...c,
            messages: c.messages.map((m) =>
              m.id !== messageId
                ? m
                : {
                    ...m,
                    blocks: m.blocks.map((b) =>
                      b.id === blockIdToUpdate && b.kind === "approval" ? { ...b, decision } : b,
                    ),
                  },
            ),
          },
    ),
  }));
  setFlash(decision === "approved" ? "Tool call approved" : "Tool call rejected");
}

export function toggleReaction(
  conversationId: string,
  messageId: string,
  direction: "up" | "down",
) {
  setState((s) => ({
    ...s,
    conversations: s.conversations.map((c) =>
      c.id !== conversationId
        ? c
        : {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId
                ? { ...m, liked: m.liked === direction ? null : direction }
                : m,
            ),
          },
    ),
  }));
}

export function selectModel(model: ModelId) {
  setState((s) => ({ ...s, model }));
}

export function createEmptyConversation(): string {
  const id = blockId("chat");
  setState((s) => ({
    ...s,
    conversations: [
      {
        id,
        title: "New chat",
        category: "Drafts",
        createdAt: new Date().toISOString(),
        messages: [],
      },
      ...s.conversations,
    ],
  }));
  return id;
}

export function createSeededConversation(title: string, prompt: string): string {
  const id = blockId("chat");
  const user = userMessage(prompt);
  setState((s) => ({
    ...s,
    streamingId: id,
    conversations: [
      { id, title, category: "Explore", createdAt: new Date().toISOString(), messages: [user] },
      ...s.conversations,
    ],
  }));
  scheduleAssistantReply(id, prompt, hashString(prompt) % 997);
  return id;
}

export type DeletedConversation = { conversation: ChatConversation; index: number };

/**
 * Removes a thread and returns the snapshot needed to undo it. Returning the
 * snapshot is what makes the undo honest — the previous version created an
 * empty draft and still announced "Conversation restored" (W11 follow-up).
 */
export function deleteConversation(id: string): DeletedConversation | null {
  const current = state.conversations.find((c) => c.id === id);
  if (!current) return null;
  const index = state.conversations.indexOf(current);
  setState((s) => ({
    ...s,
    streamingId: s.streamingId === id ? null : s.streamingId,
    conversations: s.conversations.filter((c) => c.id !== id),
    flash: "Conversation deleted",
  }));
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => setFlash(null), 2600);
  return { conversation: current, index };
}

/** Puts a deleted thread back at its original index, messages and all. */
export function restoreConversation(deleted: DeletedConversation) {
  setState((s) => {
    if (s.conversations.some((c) => c.id === deleted.conversation.id)) return s;
    const next = [...s.conversations];
    next.splice(Math.max(0, Math.min(deleted.index, next.length)), 0, deleted.conversation);
    return { ...s, conversations: next, flash: "Conversation restored" };
  });
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => setFlash(null), 2600);
}

export function resetChats() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  setState((s) => ({
    ...s,
    conversations: initialConversations,
    model: DEFAULT_MODEL,
    streamingId: null,
    flash: "Conversations reset",
  }));
}

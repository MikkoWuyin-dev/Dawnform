/*
 * In-memory mailbox store with localStorage persistence for user deltas
 * (read/star/folder moves/sent mail), so the mailbox survives reloads without
 * a backend. Implemented as a module-level external store
 * (useSyncExternalStore) so the sidebar badge, command palette, and the Mail
 * page all see the same state without prop drilling — mirroring how the
 * theme store works. The fixture baseline is `initialThreads`; "Reset demo
 * data" in the folder rail clears storage and restores it.
 */
import { useSyncExternalStore } from "react";
import { currentUser } from "../data/mock";
import {
  initialThreads,
  threadLastActivity,
  type MailAttachment,
  type MailFolderId,
  type MailThread,
  type MailThreadFolder,
} from "../data/mail";

export type ComposerMode = "new" | "reply" | "forward" | "draft";

export type ComposerState = {
  open: boolean;
  mode: ComposerMode;
  /** Set when editing an existing draft — saving or sending replaces it. */
  draftId?: string;
  /** Bumped on every open so the composer form remounts with fresh defaults. */
  defaultsKey: number;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  attachments: MailAttachment[];
};

type MailState = {
  threads: MailThread[];
  composer: ComposerState;
  flash: string | null;
};

const closedComposer: ComposerState = {
  open: false,
  mode: "new",
  defaultsKey: 0,
  to: "",
  cc: "",
  bcc: "",
  subject: "",
  body: "",
  attachments: [],
};

const STORAGE_KEY = "dawnform-mail-v2";

const loadThreads = (): MailThread[] => {
  if (typeof window === "undefined") return initialThreads;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialThreads;
    const parsed = JSON.parse(raw) as MailThread[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : initialThreads;
  } catch {
    return initialThreads;
  }
};

const persistThreads = (threads: MailThread[]) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    /* quota or privacy mode — the session store still works in memory */
  }
};

let state: MailState = { threads: loadThreads(), composer: closedComposer, flash: null };

const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};
const setState = (fn: (s: MailState) => MailState) => {
  const previousThreads = state.threads;
  state = fn(state);
  if (state.threads !== previousThreads) persistThreads(state.threads);
  emit();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => state;

export function useMailState(): MailState {
  return useSyncExternalStore(subscribe, getSnapshot);
}

/* ------------------------------ selectors ------------------------------ */

export function threadsForFolder(threads: MailThread[], folder: MailFolderId): MailThread[] {
  const rows =
    folder === "starred"
      ? threads.filter((t) => t.starred && t.folder !== "trash")
      : threads.filter((t) => t.folder === folder);
  return [...rows].sort((a, b) => threadLastActivity(b).localeCompare(threadLastActivity(a)));
}

export function unreadInFolder(threads: MailThread[], folder: MailFolderId): number {
  return (folder === "starred"
    ? threads.filter((t) => t.starred && t.folder !== "trash")
    : threads.filter((t) => t.folder === folder)
  ).filter((t) => t.unread).length;
}

/* ------------------------------- flash -------------------------------- */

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

/* --------------------------- thread actions ---------------------------- */

export function toggleStar(id: string) {
  setState((s) => ({
    ...s,
    threads: s.threads.map((t) => (t.id === id ? { ...t, starred: !t.starred } : t)),
  }));
}

export function setThreadRead(id: string, read: boolean) {
  setState((s) => ({
    ...s,
    threads: s.threads.map((t) => (t.id === id ? { ...t, unread: !read } : t)),
  }));
}

export function markFolderRead(folder: MailFolderId) {
  setState((s) => ({
    ...s,
    threads: s.threads.map((t) => {
      const inFolder =
        folder === "starred"
          ? t.starred && t.folder !== "trash"
          : t.folder === folder;
      return inFolder ? { ...t, unread: false } : t;
    }),
  }));
}

export function moveThread(id: string, folder: MailThreadFolder) {
  setState((s) => ({
    ...s,
    threads: s.threads.map((t) =>
      t.id === id ? { ...t, folder, unread: folder === "trash" ? false : t.unread } : t,
    ),
  }));
}

/** Permanently removes a thread — only offered from inside Trash. */
export function deleteThreadForever(id: string) {
  setState((s) => ({ ...s, threads: s.threads.filter((t) => t.id !== id) }));
}

/** Clears persisted mutations and restores the deterministic fixture mailbox. */
export function resetMailbox() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  setState((s) => ({ ...s, threads: initialThreads, flash: "Mailbox reset" }));
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => setFlash(null), 2600);
}

/* ------------------------------ composer ------------------------------- */

export function openComposer(init: Partial<ComposerState> & { mode?: ComposerMode } = {}) {
  setState((s) => ({
    ...s,
    composer: {
      ...closedComposer,
      ...init,
      attachments: init.attachments ?? [],
      open: true,
      defaultsKey: Date.now(),
    },
  }));
}

export function closeComposer() {
  setState((s) => ({ ...s, composer: { ...s.composer, open: false } }));
}

export function addComposerAttachment(file: { name: string; size: number }) {
  setState((s) => ({
    ...s,
    composer: {
      ...s.composer,
      attachments: [
        ...s.composer.attachments,
        { id: `att-${s.composer.defaultsKey}-${s.composer.attachments.length}`, name: file.name, size: formatBytes(file.size) },
      ],
    },
  }));
}

export function removeComposerAttachment(id: string) {
  setState((s) => ({
    ...s,
    composer: { ...s.composer, attachments: s.composer.attachments.filter((a) => a.id !== id) },
  }));
}

export type ComposerFields = {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
};

const paragraphsOf = (body: string): string[] => {
  const parts = body
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length ? parts : [""];
};

function upsertDraftThread(s: MailState, fields: ComposerFields): MailState {
  const id = s.composer.draftId ?? `draft-${Date.now()}`;
  const now = new Date().toISOString();
  const draft: MailThread = {
    id,
    folder: "drafts",
    subject: fields.subject.trim() || "(no subject)",
    starred: false,
    unread: false,
    draftTo: fields.to.trim(),
    draftCc: fields.cc.trim(),
    draftBcc: fields.bcc.trim(),
    messages: [
      {
        id: `m-${id}`,
        from: currentUser,
        to: fields.to.trim(),
        timestamp: now,
        paragraphs: paragraphsOf(fields.body),
        attachments: s.composer.attachments.length ? s.composer.attachments : undefined,
      },
    ],
  };
  const threads = s.threads.some((t) => t.id === id)
    ? s.threads.map((t) => (t.id === id ? draft : t))
    : [draft, ...s.threads];
  return { ...s, threads, composer: { ...s.composer, open: false }, flash: "Draft saved" };
}

export function saveDraft(fields: ComposerFields) {
  setState((s) => upsertDraftThread(s, fields));
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => setFlash(null), 2600);
}

export function sendMessage(fields: ComposerFields) {
  setState((s) => {
    const id = `sent-${Date.now()}`;
    const now = new Date().toISOString();
    const sent: MailThread = {
      id,
      folder: "sent",
      subject: fields.subject.trim() || "(no subject)",
      starred: false,
      unread: false,
      messages: [
        {
          id: `m-${id}`,
          from: currentUser,
          to: fields.to.trim(),
          timestamp: now,
          paragraphs: paragraphsOf(fields.body),
          attachments: s.composer.attachments.length ? s.composer.attachments : undefined,
        },
      ],
    };
    const threads = [
      sent,
      ...s.threads.filter((t) => t.id !== s.composer.draftId),
    ];
    return { ...s, threads, composer: { ...s.composer, open: false }, flash: "Message sent" };
  });
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => setFlash(null), 2600);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

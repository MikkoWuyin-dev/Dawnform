/*
 * Fixture mailbox for the Mail template — deterministic, entirely fictional.
 * Timestamps are fixed ISO strings; display formatting is relative to the
 * reader's clock, so same-day mail shows a time and older mail shows a date.
 */
import type { Person } from "./mock";

export type MailFolderId = "inbox" | "starred" | "sent" | "drafts" | "archive" | "trash";
export type MailThreadFolder = Exclude<MailFolderId, "starred">;

export type MailAttachment = {
  id: string;
  name: string;
  size: string;
};

export type MailMessage = {
  id: string;
  from: Person;
  to: string;
  timestamp: string;
  paragraphs: string[];
  attachments?: MailAttachment[];
};

export type MailThread = {
  id: string;
  folder: MailThreadFolder;
  subject: string;
  starred: boolean;
  unread: boolean;
  /** Draft threads keep the quick-edit fields here; Sent threads set them empty. */
  draftTo?: string;
  draftCc?: string;
  draftBcc?: string;
  messages: MailMessage[];
};

export const mailPeople: Record<string, Person> = {
  carlos: { id: "carlos", initials: "CI", name: "Carlos Iglesias", email: "carlos@dawnform.example", hue: "#34d399" },
  fabrikam: { id: "fabrikam", initials: "FP", name: "Fabrikam Pay", email: "receipts@fabrikam.example", hue: "#818cf8" },
  meridian: { id: "meridian", initials: "MA", name: "Meridian Air", email: "noreply@meridian-air.example", hue: "#fb923c" },
  forge: { id: "forge", initials: "FG", name: "Forge", email: "notifications@forge.example", hue: "#a3a3a3" },
  maya: { id: "maya", initials: "MO", name: "Maya Okafor", email: "maya@dawnform.example", hue: "#38bdf8" },
  amelia: { id: "amelia", initials: "AC", name: "Amelia Chen", email: "amelia@lucerne.example", hue: "#34d399" },
  ravi: { id: "ravi", initials: "RA", name: "Ravi Anand", email: "ravi@dawnform.example", hue: "#c084fc" },
  parker: { id: "parker", initials: "PW", name: "Parker Wren", email: "parker@dawnform.example", hue: "#818cf8" },
  emma: { id: "emma", initials: "EP", name: "Emma Park", email: "emma@dawnform.example", hue: "#fb7185" },
};

/* ----------------------------- formatting ----------------------------- */

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Short stamp for the list column: time today, "Yesterday", weekday, or a date. */
export function listTimestamp(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const dayDiff = Math.round((startOfDay(now).getTime() - startOfDay(d).getTime()) / 86_400_000);
  if (dayDiff <= 0) {
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Long stamp for the reading pane. */
export function fullTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const threadLastActivity = (t: MailThread): string =>
  t.messages.reduce((max, m) => (m.timestamp > max ? m.timestamp : max), t.messages[0]?.timestamp ?? "");

export const threadSnippet = (t: MailThread): string => {
  const first = t.messages[0];
  if (!first) return "";
  const text = first.paragraphs.join(" ").replace(/\s+/g, " ").trim();
  return text.length > 96 ? `${text.slice(0, 96).trimEnd()}…` : text;
};

/* ------------------------------ fixture ------------------------------- */

const me = (): Pick<MailMessage, "from"> => ({
  from: {
    id: "km",
    initials: "NR",
    name: "Nadia Rahman",
    email: "nadia@dawnform.example",
    hue: "#7c6cf0",
  },
});

export const initialThreads: MailThread[] = [
  {
    id: "launch-recap-next-steps",
    folder: "inbox",
    subject: "Launch recap + next steps",
    starred: true,
    unread: true,
    messages: [
      {
        id: "m-launch-1",
        from: mailPeople.carlos,
        to: "me",
        timestamp: "2026-04-22T10:21:00",
        paragraphs: [
          "Quick recap from this morning's launch review so we have it in writing.",
          "We agreed on the final launch date (Tuesday the 28th) and the three must-ship items: onboarding tour, billing update flow, and the new analytics dashboard.",
          "Parker and I will co-own the go/no-go checklist. Can you sync with me and Maya tomorrow at 10:30?",
        ],
      },
    ],
  },
  {
    id: "invoice-inv-0241-due-tomorrow",
    folder: "inbox",
    subject: "Invoice INV-0241 is due tomorrow",
    starred: true,
    unread: false,
    messages: [
      {
        id: "m-invoice-1",
        from: mailPeople.fabrikam,
        to: "me",
        timestamp: "2026-04-21T18:40:00",
        paragraphs: [
          "Invoice INV-0241 for $2,450.00 is due tomorrow. You can download the PDF or pay it from your dashboard.",
          "Your next invoice will be generated automatically on the 1st of the month.",
        ],
        attachments: [{ id: "a-inv", name: "INV-0241.pdf", size: "128 KB" }],
      },
    ],
  },
  {
    id: "flight-itinerary-sfo-nrt",
    folder: "inbox",
    subject: "Flight itinerary: SFO → NRT",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-flight-1",
        from: mailPeople.meridian,
        to: "me",
        timestamp: "2026-04-20T08:32:00",
        paragraphs: [
          "You're booked on flight FL-482 from San Francisco (SFO) to Tokyo Narita (NRT) on April 29. Seat 14A, economy plus.",
          "Check-in opens 24 hours before departure. Your itinerary is attached.",
        ],
        attachments: [{ id: "a-flight", name: "itinerary-FL-482.pdf", size: "96 KB" }],
      },
    ],
  },
  {
    id: "review-requested-workspace-pr",
    folder: "inbox",
    subject: "[northwind/workspace] Review requested on PR #242",
    starred: false,
    unread: true,
    messages: [
      {
        id: "m-gh-1",
        from: mailPeople.forge,
        to: "me",
        timestamp: "2026-04-22T09:02:00",
        paragraphs: [
          "Review requested on #242 — fix(template-chat): inverted scroll and bounded chat height.",
          "Carloss pushed two commits: the scroll container now measures against the message list, and the composer is pinned to the thread bottom. CI is green.",
        ],
      },
    ],
  },
  {
    id: "design-review-dashboard-v3",
    folder: "inbox",
    subject: "Design review: dashboard v3",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-design-1",
        from: mailPeople.maya,
        to: "me",
        timestamp: "2026-04-20T15:40:00",
        paragraphs: [
          "Pinging ahead of Friday's design review — here's what we'll cover:",
          "1) Final dashboard home layout with the new KPI ordering. 2) Updated chart colors to match the brand refresh. 3) Responsive behavior for the directory table header.",
          "If you have comments, leave them on the Wingtip Design file before Thursday EOD so we can address them live.",
        ],
      },
      {
        id: "m-design-2",
        ...me(),
        to: "maya@dawnform.example",
        timestamp: "2026-04-20T16:18:00",
        paragraphs: [
          "Thanks Maya — I'll drop comments tomorrow morning.",
          "One early thought: can we keep the KPI row at two rows on mobile rather than stacking everything vertically? I think it scans better.",
        ],
      },
    ],
  },
  {
    id: "weekly-summary-lucerne",
    folder: "inbox",
    subject: "Your weekly summary",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-lucerne-1",
        from: mailPeople.amelia,
        to: "me",
        timestamp: "2026-04-20T08:00:00",
        paragraphs: [
          "Here's your week in Lucerne Systems: 8 issues closed, 3 blocked issues need triage, and your cycle is on track to finish on Friday.",
          "Blocked: NW-481 (billing webhook retries), NW-495 (dark mode contrast in settings), NW-502 (flaky checkout e2e).",
        ],
      },
    ],
  },
  {
    id: "dinner-plans-saturday",
    folder: "inbox",
    subject: "Dinner plans for Saturday?",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-ravi-1",
        from: mailPeople.ravi,
        to: "me",
        timestamp: "2026-04-19T19:12:00",
        paragraphs: [
          "Are we still on for dinner on Saturday? Thinking the new ramen place on Mission around 7 — they only seat parties of four and Maya grabbed us a spot.",
        ],
      },
    ],
  },
  {
    id: "one-on-one-q2-growth-plan",
    folder: "inbox",
    subject: "1:1 notes — Q2 growth plan",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-parker-1",
        from: mailPeople.parker,
        to: "me",
        timestamp: "2026-04-17T16:05:00",
        paragraphs: [
          "Growth plan notes from our 1:1: define the H1 north-star metric by end of month, pick the two experiments to run next, and schedule a working session to wire up the instrumentation.",
          "I'll draft the experiment briefs; you take the metrics side. Let's review both on Thursday.",
        ],
      },
    ],
  },
  {
    id: "fabrikam-deposit-2450",
    folder: "inbox",
    subject: "Fabrikam Pay: $2,450 was deposited to your account",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-deposit-1",
        from: mailPeople.fabrikam,
        to: "me",
        timestamp: "2026-04-15T11:30:00",
        paragraphs: [
          "A transfer of $2,450.00 landed in your bank account ending in 6789. Fees totaled $71.05 for this period.",
        ],
      },
    ],
  },
  {
    id: "conference-cfp-deadline",
    folder: "inbox",
    subject: "Conference CFP deadline reminder",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-emma-1",
        from: mailPeople.emma,
        to: "me",
        timestamp: "2026-04-14T13:00:00",
        paragraphs: [
          "Friendly reminder: the CFP for React Summit closes this Friday at midnight. If you want to co-present the workspace rebuild talk, tell me by tomorrow so we can split the outline.",
        ],
      },
    ],
  },

  /* -------------------------------- sent -------------------------------- */
  {
    id: "re-launch-recap-next-steps",
    folder: "sent",
    subject: "Re: Launch recap + next steps",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-sent-1",
        ...me(),
        to: "carlos@dawnform.example",
        timestamp: "2026-04-22T11:02:00",
        paragraphs: [
          "Thanks for the recap — 10:30 tomorrow works. I'll prep a draft of the go/no-go checklist beforehand and send it tonight so we can fight about the red items while we're fresh.",
        ],
      },
    ],
  },
  {
    id: "proposal-q3-infra-upgrade",
    folder: "sent",
    subject: "Proposal: Q3 infrastructure upgrade",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-sent-2",
        ...me(),
        to: "parker@dawnform.example, maya@dawnform.example",
        timestamp: "2026-04-16T17:25:00",
        paragraphs: [
          "Proposal for the Q3 infrastructure upgrade: move the build cache to R2, sessions to Redis, and consolidate observability into one collector so we stop paying for three dashboards nobody opens.",
          "Estimated two weeks, mostly plumbing. Full write-up attached — tear it apart at review.",
        ],
        attachments: [{ id: "a-infra", name: "q3-infra-proposal.pdf", size: "212 KB" }],
      },
    ],
  },

  /* ------------------------------- drafts -------------------------------- */
  {
    id: "draft-roadmap-review-followup",
    folder: "drafts",
    subject: "Roadmap review follow-up",
    starred: false,
    unread: false,
    draftTo: "parker@dawnform.example",
    messages: [
      {
        id: "m-draft-1",
        ...me(),
        to: "parker@dawnform.example",
        timestamp: "2026-04-21T15:10:00",
        paragraphs: [
          "Following up on the roadmap review — a few things I wanted to put on your radar.",
        ],
      },
    ],
  },
  {
    id: "draft-hiring-plan-q3-summary",
    folder: "drafts",
    subject: "Hiring plan Q3 summary",
    starred: false,
    unread: false,
    draftTo: "leadership@dawnform.example",
    messages: [
      {
        id: "m-draft-2",
        ...me(),
        to: "leadership@dawnform.example",
        timestamp: "2026-04-19T10:00:00",
        paragraphs: [
          "Summary of the hiring plan for Q3. Roles, priorities, and timeline below.",
        ],
      },
    ],
  },

  /* ------------------------------- archive -------------------------------- */
  {
    id: "expense-report-approved",
    folder: "archive",
    subject: "Expense report approved",
    starred: false,
    unread: false,
    messages: [
      {
        id: "m-expense-1",
        from: mailPeople.parker,
        to: "me",
        timestamp: "2026-04-02T09:20:00",
        paragraphs: [
          "Your expense report for March has been approved and will be reimbursed on your next paycheck. Receipts for the offsite dinner are a little blurry, but the amounts match the card feed.",
        ],
      },
    ],
  },
];

export const FOLDER_LABELS: Record<MailFolderId, string> = {
  inbox: "Inbox",
  starred: "Starred",
  sent: "Sent",
  drafts: "Drafts",
  archive: "Archive",
  trash: "Trash",
};

export const isMailFolder = (value: string | undefined): value is MailFolderId =>
  !!value && Object.prototype.hasOwnProperty.call(FOLDER_LABELS, value);

const personByEmail = (email: string): Person | undefined =>
  Object.values(mailPeople).find((p) => p.email === email.trim().toLowerCase());

const syntheticPerson = (email: string): Person => {
  const local = email.split("@")[0] ?? email;
  const initials = local
    .split(/[.\-_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return { id: `ext-${email}`, initials: initials || "?", name: local, email, hue: "#a3a3a3" };
};

/** The person shown in list rows: recipient for sent/drafts, original sender otherwise. */
export function counterpartOf(thread: MailThread): Person {
  if (thread.folder === "sent" || thread.folder === "drafts") {
    const first = (thread.draftTo ?? thread.messages[thread.messages.length - 1]?.to ?? "")
      .split(",")[0]
      .trim();
    return personByEmail(first.toLowerCase()) ?? syntheticPerson(first || "unknown@example.com");
  }
  return thread.messages[0]?.from ?? syntheticPerson("unknown@example.com");
}

/*
 * Fixture conversations for the Chat template — deterministic, original copy.
 * Timestamps are fixed ISO strings consistent with the mailbox fixture week
 * (Apr 2026). The "model" behind every reply is a local mock; nothing is sent
 * to a backend. Display formatting reuses the mail formatters.
 */
import { listTimestamp, fullTimestamp } from "./mail";
export { listTimestamp, fullTimestamp };

export type ChatBlock =
  | { id: string; kind: "text"; text: string }
  | {
      id: string;
      kind: "reasoning";
      seconds: number;
      steps: { title: string; detail: string }[];
    }
  | {
      id: string;
      kind: "tools";
      calls: { id: string; name: string; args: string; result?: string }[];
    }
  | { id: string; kind: "approval"; callId: string; tool: string; args: string; decision?: "approved" | "rejected" }
  | { id: string; kind: "media"; src: string; alt: string; caption?: string }
  | { id: string; kind: "sources"; sources: { id: string; title: string; url: string }[] }
  | { id: string; kind: "attachment"; name: string; size: string }
  | { id: string; kind: "actions" };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  blocks: ChatBlock[];
  timestamp: string;
  liked?: "up" | "down" | null;
};

export type ChatConversation = {
  id: string;
  title: string;
  category: string;
  createdAt: string;
  messages: ChatMessage[];
};

export const MODEL_OPTIONS = [
  { id: "aster-2-pro", label: "Aster 2 Pro" },
  { id: "basalt-3-opus", label: "Basalt 3 Opus" },
  { id: "basalt-3-sonnet", label: "Basalt 3 Sonnet" },
  { id: "cinder-2-pro", label: "Cinder 2 Pro" },
] as const;

export type ModelId = (typeof MODEL_OPTIONS)[number]["id"];

export const DEFAULT_MODEL: ModelId = "aster-2-pro";

export const conversationLastActivity = (c: ChatConversation): string =>
  c.messages.reduce(
    (max, m) => (m.timestamp > max ? m.timestamp : max),
    c.createdAt,
  );

export const conversationSnippet = (c: ChatConversation): string => {
  const firstUser = c.messages.find((m) => m.role === "user");
  const text = firstUser?.blocks
    .filter((b): b is Extract<ChatBlock, { kind: "text" }> => b.kind === "text")
    .map((b) => b.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "No messages yet";
  return text.length > 88 ? `${text.slice(0, 88).trimEnd()}…` : text;
};

const txt = (id: string, text: string): ChatBlock => ({ id, kind: "text", text });
const actions = (id: string): ChatBlock => ({ id, kind: "actions" });

export const initialConversations: ChatConversation[] = [
  {
    id: "assistant-showcase",
    title: "AI workspace showcase",
    category: "Components",
    createdAt: "2026-04-22T09:00:00",
    messages: [
      {
        id: "msg-showcase-1",
        role: "user",
        timestamp: "2026-04-22T09:00:00",
        blocks: [txt("b-showcase-1", "Walk me through the AI chat primitives in this workspace.")],
      },
      {
        id: "msg-showcase-2",
        role: "assistant",
        timestamp: "2026-04-22T09:00:30",
        blocks: [
          {
            id: "b-showcase-reasoning",
            kind: "reasoning",
            seconds: 4,
            steps: [
              {
                title: "Search",
                detail: "Reviewed the public component demos for Markdown block memoization and code-block rendering.",
              },
              {
                title: "Plan",
                detail: "Mapped agent steps to ChainOfThought and loading states to shimmer text plus a loader.",
              },
            ],
          },
          txt(
            "b-showcase-2a",
            "Here is a concise answer with **markdown** support:\n\n- Presentation-only components — your app owns the message array\n- Streaming status lives in one place: `ready`, `streaming`, `submitted`\n- Compose `ChatMessage`, `Markdown`, and `ChainOfThought` explicitly",
          ),
          txt(
            "b-showcase-2b",
            "```ts\nexport type ChatStatus = \"ready\" | \"streaming\" | \"submitted\";\n```",
          ),
          actions("b-showcase-actions-1"),
        ],
      },
      {
        id: "msg-showcase-3",
        role: "user",
        timestamp: "2026-04-22T09:02:00",
        blocks: [txt("b-showcase-3", "Show me tool calls — streaming, grouped, and approval.")],
      },
      {
        id: "msg-showcase-4",
        role: "assistant",
        timestamp: "2026-04-22T09:02:20",
        blocks: [
          {
            id: "b-showcase-tools",
            kind: "tools",
            calls: [
              {
                id: "call-searchdocs",
                name: "searchDocs",
                args: '{\n  "query": "open-source chat components"\n}',
                result: '{\n  "hits": 12,\n  "top": "ChatTool"\n}',
              },
              {
                id: "call-fetchpage",
                name: "fetchPage",
                args: '{\n  "path": "/components/chat-tool"\n}',
                result: '{\n  "title": "ChatTool",\n  "words": 420\n}',
              },
            ],
          },
          {
            id: "b-showcase-approval",
            kind: "approval",
            callId: "call-sendemail",
            tool: "sendEmail",
            args: '{\n  "to": "team@dawnform.example",\n  "subject": "Launch update"\n}',
          },
          actions("b-showcase-actions-2"),
        ],
      },
      {
        id: "msg-showcase-5",
        role: "user",
        timestamp: "2026-04-22T09:03:00",
        blocks: [txt("b-showcase-5", "What do skeleton loaders look like while a reply is pending?")],
      },
      {
        id: "msg-showcase-6",
        role: "assistant",
        timestamp: "2026-04-22T09:03:15",
        blocks: [
          txt(
            "b-showcase-6",
            "While a reply is pending, the thread shows a **shimmer placeholder**: the assistant avatar with a pulsing \"Thinking…\" row and three soft bars that fade in sequence.\n\nIn this rebuild that state is real — send any message below and you'll see the loader, then the canned answer swaps in.",
          ),
          actions("b-showcase-actions-3"),
        ],
      },
      {
        id: "msg-showcase-7",
        role: "user",
        timestamp: "2026-04-22T09:04:00",
        blocks: [txt("b-showcase-7", "Show media and compact actions too.")],
      },
      {
        id: "msg-showcase-8",
        role: "assistant",
        timestamp: "2026-04-22T09:04:20",
        blocks: [
          txt("b-showcase-8a", "Assistant messages can include media and a minimal action set beneath the body."),
          {
            id: "b-showcase-media",
            kind: "media",
            src: "/chat/component-architecture.png",
            alt: "Component architecture diagram",
            caption: "Figure 1 — Prompt input, store, and thread composition.",
          },
          actions("b-showcase-actions-4"),
        ],
      },
      {
        id: "msg-showcase-9",
        role: "user",
        timestamp: "2026-04-22T09:05:00",
        blocks: [txt("b-showcase-9", "Show sources and file attachments.")],
      },
      {
        id: "msg-showcase-10",
        role: "assistant",
        timestamp: "2026-04-22T09:05:30",
        blocks: [
          txt("b-showcase-10a", "Answers can cite their sources inline and travel with attachments. The PDF below is the audit this summary is based on."),
          { id: "b-showcase-attachment", kind: "attachment", name: "design-system-audit.pdf", size: "2.4 MB" },
          {
            id: "b-showcase-sources",
            kind: "sources",
            sources: [
              { id: "src-1", title: "HeroUI v3 (open source)", url: "https://heroui.com" },
              { id: "src-2", title: "Tailwind Variants", url: "https://tailwind-variants.org" },
              { id: "src-3", title: "Recharts", url: "https://recharts.org" },
            ],
          },
          actions("b-showcase-actions-5"),
        ],
      },
      {
        id: "msg-showcase-11",
        role: "user",
        timestamp: "2026-04-22T09:06:00",
        blocks: [txt("b-showcase-11", "What can you tell me about this wireframe?")],
      },
      {
        id: "msg-showcase-12",
        role: "assistant",
        timestamp: "2026-04-22T09:06:15",
        blocks: [
          txt(
            "b-showcase-12",
            "The wireframe follows a familiar dashboard shell with a persistent sidebar, top bar, and a scrollable content region for cards and charts — the same shape as the rebuilt Dashboard in this repo.\n\nKey reads: the sidebar owns navigation, the header owns global actions, and every panel inside the content region is an independent card that can be re-tinted by a skin.",
          ),
          actions("b-showcase-actions-6"),
        ],
      },
    ],
  },
  {
    id: "quick-recipes-for-dinner",
    title: "Quick weeknight dinners",
    category: "Cooking",
    createdAt: "2026-04-21T19:05:00",
    messages: [
      {
        id: "msg-dinner-1",
        role: "user",
        timestamp: "2026-04-21T19:05:00",
        blocks: [txt("b-dinner-1", "I don't have much time tonight. Any quick dinner ideas?")],
      },
      {
        id: "msg-dinner-2",
        role: "assistant",
        timestamp: "2026-04-21T19:05:15",
        blocks: [txt("b-dinner-2", "Sure! Are you cooking for yourself or more people?"), actions("b-dinner-actions-1")],
      },
      {
        id: "msg-dinner-3",
        role: "user",
        timestamp: "2026-04-21T19:06:00",
        blocks: [txt("b-dinner-3", "Just for me. Something easy but not boring.")],
      },
      {
        id: "msg-dinner-4",
        role: "assistant",
        timestamp: "2026-04-21T19:06:20",
        blocks: [
          txt(
            "b-dinner-4",
            "Got it. Here are a few quick options (15–20 min):\n\n- **Garlic chicken stir-fry** — chicken breast, garlic, soy sauce, frozen veggies. Serve with rice or tortillas.\n- **Pasta aglio e olio, upgraded** — olive oil, garlic, chili flakes; add shrimp or mushrooms if you have them.\n- **Egg wrap** — eggs, cheese, whatever veggies you have, wrapped in a tortilla.",
          ),
          actions("b-dinner-actions-2"),
        ],
      },
      {
        id: "msg-dinner-5",
        role: "user",
        timestamp: "2026-04-21T19:08:00",
        blocks: [txt("b-dinner-5", "How does option 3 look? I want to see if I'd like it.")],
      },
      {
        id: "msg-dinner-6",
        role: "assistant",
        timestamp: "2026-04-21T19:08:20",
        blocks: [
          txt(
            "b-dinner-6",
            "Option 3 is the easiest win: golden tortilla, softly set egg, melted cheese, and any crunchy veg you have lying around. If you like breakfast burritos, you'll like this.",
          ),
          actions("b-dinner-actions-3"),
        ],
      },
    ],
  },
  {
    id: "launch-plan-for-q3-rollout",
    title: "Launch plan framework",
    category: "Product",
    createdAt: "2026-04-19T10:00:00",
    messages: [
      {
        id: "msg-launch-1",
        role: "user",
        timestamp: "2026-04-19T10:00:00",
        blocks: [txt("b-launch-1", "Give me a reusable framework for a Q3 product launch plan.")],
      },
      {
        id: "msg-launch-2",
        role: "assistant",
        timestamp: "2026-04-19T10:00:25",
        blocks: [
          txt(
            "b-launch-2",
            "A launch plan that survives contact with reality:\n\n- **Alignment (week 1)** — one-pager with problem, audience, and the three messages that must land. Reviewers: PM, design, eng leads.\n- **Beta (weeks 2–4)** — 20 friendly customers, a feedback channel, and a weekly triage. Decide the go/no-go bar up front.\n- **Assets (week 5)** — demo video, migration guide, pricing note, internal FAQ.\n- **Launch (week 6)** — phased rollout (5% → 50% → 100%), status page ready, rollback rehearsed.\n- **Measurement (weeks 7–8)** — activation, retention, support volume; one retro, one write-up.",
          ),
          actions("b-launch-actions-1"),
        ],
      },
    ],
  },
  {
    id: "rewrite-homepage-value-prop",
    title: "Homepage positioning variants",
    category: "Marketing",
    createdAt: "2026-04-15T14:30:00",
    messages: [
      {
        id: "msg-position-1",
        role: "user",
        timestamp: "2026-04-15T14:30:00",
        blocks: [txt("b-position-1", "Rewrite our homepage value prop for skeptical decision makers. Give me three variants.")],
      },
      {
        id: "msg-position-2",
        role: "assistant",
        timestamp: "2026-04-15T14:30:40",
        blocks: [
          txt(
            "b-position-2",
            "Three variants, different angles, all decision-maker-proof:\n\n- **Outcome-first** — \"Ship the launch, not the status meetings. This workspace collapses release prep into one place.\"\n- **Risk-first** — \"The template your CFO will sign off on. Fixed-scope, fixed-price, live in six weeks — or you don't pay for the last mile.\"\n- **Proof-first** — \"Every screen in this demo is wired end to end. See the teardown in the component kit.\"",
          ),
          actions("b-position-actions-1"),
        ],
      },
    ],
  },
  {
    id: "weekly-team-update-summary",
    title: "Weekly status templates",
    category: "Team",
    createdAt: "2026-04-18T16:00:00",
    messages: [
      {
        id: "msg-status-1",
        role: "user",
        timestamp: "2026-04-18T16:00:00",
        blocks: [txt("b-status-1", "Turn this into a paste-friendly weekly note: shipped billing retry fix, blocked on HERO-495 contrast, hiring loop starts Monday, metrics green except activation.")],
      },
      {
        id: "msg-status-2",
        role: "assistant",
        timestamp: "2026-04-18T16:00:30",
        blocks: [
          txt(
            "b-status-2",
            "**Week of Apr 20 — team update**\n\n- **Shipped** — billing webhook retry fix (HERO-481) closed; dunning emails now respect grace periods.\n- **Blocked** — HERO-495 (dark-mode contrast in settings). Needs a design pass before it can merge.\n- **Hiring** — backend loop starts Monday; panel assignments sent Friday.\n- **Metrics** — activation dipped 2 points WoW; everything else green. Digging into the onboarding tour drop-off this week.",
          ),
          actions("b-status-actions-1"),
        ],
      },
    ],
  },
  {
    id: "manager-one-on-one-agendas",
    title: "Manager 1:1 agendas",
    category: "Management",
    createdAt: "2026-04-12T09:30:00",
    messages: [
      {
        id: "msg-1on1-1",
        role: "user",
        timestamp: "2026-04-12T09:30:00",
        blocks: [txt("b-1on1-1", "Give me a 1:1 agenda template that balances growth, blockers, and wellbeing.")],
      },
      {
        id: "msg-1on1-2",
        role: "assistant",
        timestamp: "2026-04-12T09:30:25",
        blocks: [
          txt(
            "b-1on1-2",
            "A 30-minute 1:1 that doesn't drift:\n\n- **Check-in (5)** — one word on energy; anything on their mind before the agenda.\n- **Blockers (10)** — what's stuck, what they need from you. Default to unblocking, not status.\n- **Growth (10)** — one skill or scope conversation per week; rotate across the quarter.\n- **Wellbeing (5)** — load check, PTO, and one thing that would make the next week 10% easier.",
          ),
          actions("b-1on1-actions-1"),
        ],
      },
    ],
  },
  {
    id: "pricing-model-comparisons",
    title: "Pricing model comparisons",
    category: "Business",
    createdAt: "2026-04-10T11:00:00",
    messages: [
      {
        id: "msg-pricing-1",
        role: "user",
        timestamp: "2026-04-10T11:00:00",
        blocks: [txt("b-pricing-1", "Compare usage-based, seat-based, and hybrid pricing for a developer tool.")],
      },
      {
        id: "msg-pricing-2",
        role: "assistant",
        timestamp: "2026-04-10T11:00:35",
        blocks: [
          txt(
            "b-pricing-2",
            "How the three models behave for a dev tool:\n\n- **Usage-based** — aligns price with value, expansion revenue is automatic, but revenue is lumpy and buyers fear runaway bills. Cap it with soft limits and alerts.\n- **Seat-based** — predictable for the buyer, painful for adoption (every new seat is a procurement event). Best when the whole team lives in the product daily.\n- **Hybrid** — seat floor plus usage ceiling; most common winner for infra tools. Keeps the sales motion simple and still captures expansion.\n\nDefault recommendation for a dev tool: hybrid with a generous free tier and a single committed-use discount at the top.",
          ),
          actions("b-pricing-actions-1"),
        ],
      },
    ],
  },
];

/* ------------------------------ library ------------------------------- */

export type LibraryItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  tag: string;
  updated: string;
  conversationId: string;
};

export const libraryItems: LibraryItem[] = [
  {
    id: "lib-showcase",
    title: "AI workspace showcase",
    description: "Demo thread for Markdown, ChainOfThought, loaders, and message actions.",
    category: "Components",
    tag: "Demo",
    updated: "Just now",
    conversationId: "assistant-showcase",
  },
  {
    id: "lib-dinner",
    title: "Quick weeknight dinners",
    description: "Prompts, tone presets, and examples for quick, interesting weeknight dinners.",
    category: "Cooking",
    tag: "Everyday",
    updated: "Yesterday",
    conversationId: "quick-recipes-for-dinner",
  },
  {
    id: "lib-launch",
    title: "Launch plan framework",
    description: "A reusable framework for software launch plans: alignment, beta, assets, measurement.",
    category: "Product",
    tag: "GTM",
    updated: "3 days ago",
    conversationId: "launch-plan-for-q3-rollout",
  },
  {
    id: "lib-positioning",
    title: "Homepage positioning variants",
    description: "Homepage positioning variants for product teams, tuned for skeptical decision makers.",
    category: "Marketing",
    tag: "Copywriting",
    updated: "Last week",
    conversationId: "rewrite-homepage-value-prop",
  },
  {
    id: "lib-status",
    title: "Weekly status templates",
    description: "Weekly status templates that group progress, risks, and next steps in one paste-friendly note.",
    category: "Team",
    tag: "Ops",
    updated: "Last week",
    conversationId: "weekly-team-update-summary",
  },
  {
    id: "lib-1on1",
    title: "Manager 1:1 agendas",
    description: "1:1 agenda prompts that balance growth, blockers, and wellbeing.",
    category: "Management",
    tag: "Feedback",
    updated: "Earlier this month",
    conversationId: "manager-one-on-one-agendas",
  },
  {
    id: "lib-pricing",
    title: "Pricing model comparisons",
    description: "Pricing comparison frameworks for usage-based, seat-based, and hybrid SaaS models.",
    category: "Business",
    tag: "Pricing",
    updated: "Earlier this month",
    conversationId: "pricing-model-comparisons",
  },
];

/* ------------------------------ explore ------------------------------- */

export type ExplorePrompt = {
  id: string;
  title: string;
  subtitle: string;
  /** The seed user message injected into the new conversation. */
  prompt: string;
};

export const exploreSections: { id: string; title: string; description: string; prompts: ExplorePrompt[] }[] = [
  {
    id: "at-work",
    title: "At work",
    description: "Status notes, specs, and planning helpers.",
    prompts: [
      {
        id: "exp-weekly",
        title: "Write my weekly team update",
        subtitle: "Generate a team-ready weekly status note from scattered updates.",
        prompt: "Generate a team-ready weekly status note from these scattered updates: shipped the billing retry fix, blocked on dark-mode contrast, hiring loop starts Monday, activation dipped 2 points.",
      },
      {
        id: "exp-brief",
        title: "One-page product brief",
        subtitle: "Produce a one-pager for a product brief with problem, solution, and scope.",
        prompt: "Produce a one-page product brief for a saved-views feature: problem, proposed solution, scope in/out, success metrics, and open questions.",
      },
      {
        id: "exp-release",
        title: "Feature release note",
        subtitle: "Draft a ready-to-send release note for a new feature launch.",
        prompt: "Draft a ready-to-send release note for launching saved views in our analytics dashboard: what's new, why it matters, how to use it, limitations.",
      },
    ],
  },
  {
    id: "writing",
    title: "Writing & editing",
    description: "Clearer, faster, and more specific.",
    prompts: [
      {
        id: "exp-exec",
        title: "Rewrite for an executive",
        subtitle: "Rewrite a rough paragraph for a skeptical executive reader.",
        prompt: "Rewrite a rough paragraph for a skeptical executive reader: lead with the decision, cut hedging, keep it under 120 words.",
      },
      {
        id: "exp-narrative",
        title: "Meeting notes to narrative",
        subtitle: "Turn meeting notes into a tight narrative summary with decisions and owners.",
        prompt: "Turn these meeting notes into a tight narrative summary with decisions, owners, and dates: discussed launch date, picked the 28th; Maya owns design QA; I own rollback plan; pricing page deferred.",
      },
      {
        id: "exp-copy",
        title: "Sharper marketing copy",
        subtitle: "Tighten marketing copy with specific, benefit-led phrasing for product teams.",
        prompt: "Tighten this marketing copy with specific, benefit-led phrasing for product teams: 'Our platform helps teams move faster and ship higher quality products with confidence.'",
      },
    ],
  },
  {
    id: "planning",
    title: "Planning & ops",
    description: "Structured plans and agendas you can actually use.",
    prompts: [
      {
        id: "exp-checklist",
        title: "Launch checklist from a brief",
        subtitle: "Turn a product brief into a week-by-week launch checklist with owners.",
        prompt: "Turn a product brief into a week-by-week launch checklist with owners for the saved-views launch: alignment, beta, assets, rollout, measurement.",
      },
      {
        id: "exp-306090",
        title: "30/60/90 for a new hire",
        subtitle: "Plan a 30/60/90 for a new hire on a product team with clear milestones.",
        prompt: "Plan a 30/60/90 for a new frontend engineer on our product team: first-month milestones, second and third months, and how to measure ramp.",
      },
      {
        id: "exp-quarter",
        title: "Quarterly planning agenda",
        subtitle: "Draft a quarterly planning agenda that balances roadmap and metrics.",
        prompt: "Draft a quarterly planning agenda that balances roadmap and metrics: pre-reads, review of last quarter, two candidate bets, capacity, risks, comms.",
      },
    ],
  },
];

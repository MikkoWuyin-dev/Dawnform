export type DealStage =
  | "lead"
  | "qualification"
  | "demo"
  | "trial"
  | "proposal"
  | "won"
  | "lost";

export type ForecastCategory = "Pipeline" | "Best case" | "Commit";

export type Deal = {
  id: string;
  title: string;
  accountId: string;
  accountName: string;
  domain: string;
  ownerName: string;
  value: number; // in USD thousands, e.g. 890 => $890K
  probability: number;
  stage: DealStage;
  forecast: ForecastCategory;
  closeDate: string;
  daysInStage: number;
  notes: string;
};

export type Account = {
  id: string;
  name: string;
  domain: string;
  industry: string[];
  ownerName: string;
  openDeals: number;
  pipelineValue: number; // in USD thousands
  winProbability: number;
  lastInteraction: string;
  activitySeries: number[];
  headquarters: string;
  employees: string;
};

export type Contact = {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  accountId: string;
  accountName: string;
  domain: string;
  lastInteraction: string;
  phone: string;
};

export type CrmActivity = {
  id: string;
  accountId: string;
  type: "call" | "email" | "meeting" | "note";
  title: string;
  actor: string;
  timestamp: string;
  summary: string;
};

export const DEAL_STAGES: { id: DealStage; label: string }[] = [
  { id: "lead", label: "Lead" },
  { id: "qualification", label: "Qualification" },
  { id: "demo", label: "Demo" },
  { id: "trial", label: "Trial" },
  { id: "proposal", label: "Proposal" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
];

export const CREATED_VS_CLOSED = [
  { date: "Aug 20", created: 4, closed: 2 },
  { date: "Aug 25", created: 6, closed: 3 },
  { date: "Aug 28", created: 3, closed: 4 },
  { date: "Sep 2", created: 7, closed: 2 },
  { date: "Sep 5", created: 5, closed: 5 },
  { date: "Sep 9", created: 8, closed: 4 },
  { date: "Sep 12", created: 6, closed: 6 },
  { date: "Sep 16", created: 5, closed: 4 },
];

export const DAYS_TO_CLOSE = [
  { date: "Aug 20", typical: 28, slow: 46, stalled: 68 },
  { date: "Aug 25", typical: 26, slow: 44, stalled: 72 },
  { date: "Aug 28", typical: 30, slow: 49, stalled: 70 },
  { date: "Sep 2", typical: 25, slow: 42, stalled: 64 },
  { date: "Sep 5", typical: 27, slow: 45, stalled: 66 },
  { date: "Sep 9", typical: 24, slow: 40, stalled: 61 },
  { date: "Sep 12", typical: 22, slow: 38, stalled: 58 },
  { date: "Sep 16", typical: 23, slow: 39, stalled: 55 },
];

export const WEIGHTED_FORECAST = [
  { label: "Open pipeline", value: "$1M", pct: 17, token: "var(--chart-1)" },
  { label: "Best case", value: "$2.7M", pct: 44, token: "var(--chart-2)" },
  { label: "Commit", value: "$2.3M", pct: 39, token: "var(--chart-3)" },
];

export const INITIAL_ACCOUNTS: Account[] = [
  {
    id: "acc-northwind",
    name: "Northwind Labs",
    domain: "northwind.example",
    industry: ["Software", "Semiconductors", "AI"],
    ownerName: "Leon Brooks",
    openDeals: 3,
    pipelineValue: 890,
    winProbability: 84,
    lastInteraction: "Today, 8:15 AM",
    activitySeries: [4, 7, 5, 9, 8, 12, 10],
    headquarters: "Santa Clara, CA",
    employees: "29,600",
  },
  {
    id: "acc-contoso",
    name: "Contoso Data",
    domain: "contoso.example",
    industry: ["Software", "Data Analytics", "Cloud"],
    ownerName: "Maya Chen",
    openDeals: 2,
    pipelineValue: 780,
    winProbability: 80,
    lastInteraction: "Yesterday, 1:40 PM",
    activitySeries: [3, 5, 6, 4, 8, 7, 9],
    headquarters: "Bozeman, MT",
    employees: "7,200",
  },
  {
    id: "acc-fabrikam",
    name: "Fabrikam Pay",
    domain: "fabrikam.example",
    industry: ["Financial Services", "Payments"],
    ownerName: "Maya Chen",
    openDeals: 2,
    pipelineValue: 720,
    winProbability: 77,
    lastInteraction: "Sep 14, 4:05 PM",
    activitySeries: [6, 5, 8, 7, 9, 8, 11],
    headquarters: "South San Francisco, CA",
    employees: "8,000",
  },
  {
    id: "acc-adatum",
    name: "Adatum Creative",
    domain: "adatum.example",
    industry: ["Software", "Digital Media"],
    ownerName: "Ines Silva",
    openDeals: 2,
    pipelineValue: 640,
    winProbability: 72,
    lastInteraction: "Sep 13, 11:22 AM",
    activitySeries: [2, 4, 5, 6, 5, 7, 6],
    headquarters: "San Jose, CA",
    employees: "29,900",
  },
  {
    id: "acc-tailspin",
    name: "Tailspin Cloud",
    domain: "tailspin.example",
    industry: ["Software", "Cloud Computing"],
    ownerName: "Leon Brooks",
    openDeals: 4,
    pipelineValue: 615,
    winProbability: 81,
    lastInteraction: "Jun 19, 2:31 PM",
    activitySeries: [5, 6, 4, 7, 8, 9, 8],
    headquarters: "San Francisco, CA",
    employees: "3,800",
  },
  {
    id: "acc-proseware",
    name: "Proseware Observability",
    domain: "proseware.example",
    industry: ["Software", "Observability"],
    ownerName: "Leon Brooks",
    openDeals: 2,
    pipelineValue: 610,
    winProbability: 74,
    lastInteraction: "Sep 12, 3:18 PM",
    activitySeries: [4, 5, 7, 6, 8, 7, 10],
    headquarters: "New York, NY",
    employees: "5,200",
  },
  {
    id: "acc-litware",
    name: "Litware Collab",
    domain: "litware.example",
    industry: ["Software", "Collaboration"],
    ownerName: "Leon Brooks",
    openDeals: 2,
    pipelineValue: 540,
    winProbability: 79,
    lastInteraction: "Sep 6, 4:51 PM",
    activitySeries: [3, 4, 6, 5, 7, 6, 8],
    headquarters: "San Francisco, CA",
    employees: "2,500",
  },
  {
    id: "acc-wingtip",
    name: "Wingtip Design",
    domain: "wingtip.example",
    industry: ["Software", "Developer Tools"],
    ownerName: "Maya Chen",
    openDeals: 2,
    pipelineValue: 495,
    winProbability: 68,
    lastInteraction: "Sep 9, 5:44 PM",
    activitySeries: [5, 3, 4, 6, 5, 7, 6],
    headquarters: "San Francisco, CA",
    employees: "1,400",
  },
  {
    id: "acc-adventure",
    name: "Adventure Works",
    domain: "adventure-works.example",
    industry: ["Automotive", "Energy"],
    ownerName: "Maya Chen",
    openDeals: 3,
    pipelineValue: 480,
    winProbability: 76,
    lastInteraction: "Today, 10:42 AM",
    activitySeries: [4, 6, 5, 8, 7, 9, 9],
    headquarters: "Austin, TX",
    employees: "140,000",
  },
  {
    id: "acc-trey",
    name: "Trey Research",
    domain: "trey.example",
    industry: ["Software", "Developer Tools"],
    ownerName: "Ines Silva",
    openDeals: 2,
    pipelineValue: 292,
    winProbability: 64,
    lastInteraction: "Sep 11, 9:50 AM",
    activitySeries: [2, 3, 4, 5, 4, 6, 5],
    headquarters: "Sydney, Australia",
    employees: "11,000",
  },
];

export const INITIAL_DEALS: Deal[] = [
  {
    id: "deal-1",
    title: "Field service workspace",
    accountId: "acc-trey",
    accountName: "Coho Storage",
    domain: "coho.example",
    ownerName: "Theo Martin",
    value: 184,
    probability: 48,
    stage: "lead",
    forecast: "Pipeline",
    closeDate: "Oct 18",
    daysInStage: 5,
    notes: "Initial discovery call completed; security questionnaire pending.",
  },
  {
    id: "deal-2",
    title: "Creative operations pilot",
    accountId: "acc-adatum",
    accountName: "Graphic Design Institute",
    domain: "graphic-design.example",
    ownerName: "Ines Silva",
    value: 126,
    probability: 39,
    stage: "lead",
    forecast: "Pipeline",
    closeDate: "Nov 4",
    daysInStage: 9,
    notes: "Evaluating multi-brand asset governance.",
  },
  {
    id: "deal-3",
    title: "Issue ops expansion",
    accountId: "acc-wingtip",
    accountName: "Lucerne Systems",
    domain: "lucerne.example",
    ownerName: "Theo Martin",
    value: 186,
    probability: 46,
    stage: "lead",
    forecast: "Pipeline",
    closeDate: "Nov 14",
    daysInStage: 4,
    notes: "Inbound from VP Engineering.",
  },
  {
    id: "deal-4",
    title: "Research cloud expansion",
    accountId: "acc-trey",
    accountName: "Trey Research",
    domain: "trey.example",
    ownerName: "Ines Silva",
    value: 292,
    probability: 64,
    stage: "qualification",
    forecast: "Pipeline",
    closeDate: "Oct 11",
    daysInStage: 17,
    notes: "Technical champion confirmed budget for Q4.",
  },
  {
    id: "deal-5",
    title: "Design systems workspace",
    accountId: "acc-wingtip",
    accountName: "Wingtip Design",
    domain: "wingtip.example",
    ownerName: "Maya Chen",
    value: 495,
    probability: 68,
    stage: "qualification",
    forecast: "Pipeline",
    closeDate: "Nov 7",
    daysInStage: 10,
    notes: "Aligning on enterprise SSO and audit log requirements.",
  },
  {
    id: "deal-6",
    title: "Grid operations rollout",
    accountId: "acc-adventure",
    accountName: "Adventure Works",
    domain: "adventure-works.example",
    ownerName: "Maya Chen",
    value: 480,
    probability: 76,
    stage: "demo",
    forecast: "Best case",
    closeDate: "Sep 28",
    daysInStage: 8,
    notes: "Live architecture walkthrough scheduled with grid ops team.",
  },
  {
    id: "deal-7",
    title: "Creative ops analytics",
    accountId: "acc-adatum",
    accountName: "Adatum Creative",
    domain: "adatum.example",
    ownerName: "Ines Silva",
    value: 640,
    probability: 72,
    stage: "demo",
    forecast: "Best case",
    closeDate: "Nov 3",
    daysInStage: 6,
    notes: "Custom dashboard demo well received.",
  },
  {
    id: "deal-8",
    title: "Observability command center",
    accountId: "acc-proseware",
    accountName: "Proseware Observability",
    domain: "proseware.example",
    ownerName: "Leon Brooks",
    value: 610,
    probability: 74,
    stage: "demo",
    forecast: "Best case",
    closeDate: "Oct 29",
    daysInStage: 8,
    notes: "Comparing telemetry ingestion throughput.",
  },
  {
    id: "deal-9",
    title: "Fleet command platform",
    accountId: "acc-litware",
    accountName: "Litware Collab",
    domain: "litware.example",
    ownerName: "Leon Brooks",
    value: 540,
    probability: 79,
    stage: "trial",
    forecast: "Commit",
    closeDate: "Sep 30",
    daysInStage: 14,
    notes: "30-day sandbox active with 45 power users.",
  },
  {
    id: "deal-10",
    title: "Inference platform rollout",
    accountId: "acc-northwind",
    accountName: "Northwind Labs",
    domain: "northwind.example",
    ownerName: "Leon Brooks",
    value: 890,
    probability: 84,
    stage: "trial",
    forecast: "Commit",
    closeDate: "Oct 9",
    daysInStage: 11,
    notes: "Procurement review running in parallel with pilot.",
  },
  {
    id: "deal-11",
    title: "Warehouse collaboration suite",
    accountId: "acc-contoso",
    accountName: "Contoso Data",
    domain: "contoso.example",
    ownerName: "Maya Chen",
    value: 780,
    probability: 80,
    stage: "proposal",
    forecast: "Best case",
    closeDate: "Oct 16",
    daysInStage: 9,
    notes: "Redlines on MSA returned; final pricing shared.",
  },
  {
    id: "deal-12",
    title: "Revenue operations workspace",
    accountId: "acc-fabrikam",
    accountName: "Fabrikam Pay",
    domain: "fabrikam.example",
    ownerName: "Maya Chen",
    value: 720,
    probability: 77,
    stage: "proposal",
    forecast: "Commit",
    closeDate: "Oct 21",
    daysInStage: 14,
    notes: "CFO sign-off targeted for Friday.",
  },
  {
    id: "deal-13",
    title: "Flight systems modernization",
    accountId: "acc-tailspin",
    accountName: "Tailspin Cloud",
    domain: "tailspin.example",
    ownerName: "Leon Brooks",
    value: 615,
    probability: 100,
    stage: "won",
    forecast: "Commit",
    closeDate: "Sep 24",
    daysInStage: 16,
    notes: "Signed 3-year enterprise agreement.",
  },
  {
    id: "deal-14",
    title: "Lab data governance",
    accountId: "acc-proseware",
    accountName: "Blue Yonder Meetings",
    domain: "blue-yonder.example",
    ownerName: "Leon Brooks",
    value: 276,
    probability: 0,
    stage: "lost",
    forecast: "Pipeline",
    closeDate: "Sep 25",
    daysInStage: 24,
    notes: "Deferred to next fiscal year due to budget freeze.",
  },
];

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: "con-1",
    name: "Freja Lind",
    email: "freja.lind@adventure-works.example",
    jobTitle: "VP, Grid Operations",
    accountId: "acc-adventure",
    accountName: "Adventure Works",
    domain: "adventure-works.example",
    lastInteraction: "Today",
    phone: "+1 (512) 555-0142",
  },
  {
    id: "con-2",
    name: "Soren Blake",
    email: "soren.blake@northwind.example",
    jobTitle: "VP, Infrastructure",
    accountId: "acc-northwind",
    accountName: "Northwind Labs",
    domain: "northwind.example",
    lastInteraction: "Today",
    phone: "+1 (408) 555-0198",
  },
  {
    id: "con-3",
    name: "Gwen Hartley",
    email: "gwen.hartley@contoso.example",
    jobTitle: "SVP, Data Platform",
    accountId: "acc-contoso",
    accountName: "Contoso Data",
    domain: "contoso.example",
    lastInteraction: "Yesterday",
    phone: "+1 (406) 555-0117",
  },
  {
    id: "con-4",
    name: "Adrian Cole",
    email: "adrian.cole@fabrikam.example",
    jobTitle: "Head of Revenue Operations",
    accountId: "acc-fabrikam",
    accountName: "Fabrikam Pay",
    domain: "fabrikam.example",
    lastInteraction: "Sep 14",
    phone: "+1 (415) 555-0163",
  },
  {
    id: "con-5",
    name: "Colin Hayes",
    email: "colin.hayes@adatum.example",
    jobTitle: "Director, Creative Operations",
    accountId: "acc-adatum",
    accountName: "Adatum Creative",
    domain: "adatum.example",
    lastInteraction: "Sep 13",
    phone: "+1 (408) 555-0129",
  },
  {
    id: "con-6",
    name: "Mira Solis",
    email: "mira.solis@proseware.example",
    jobTitle: "VP, Platform Engineering",
    accountId: "acc-proseware",
    accountName: "Proseware Observability",
    domain: "proseware.example",
    lastInteraction: "Sep 12",
    phone: "+1 (212) 555-0184",
  },
  {
    id: "con-7",
    name: "Amina Bell",
    email: "amina.bell@trey.example",
    jobTitle: "Director of Research",
    accountId: "acc-trey",
    accountName: "Trey Research",
    domain: "trey.example",
    lastInteraction: "Sep 11",
    phone: "+1 (415) 555-0175",
  },
  {
    id: "con-8",
    name: "Niko Hart",
    email: "niko.hart@litware.example",
    jobTitle: "VP, Engineering",
    accountId: "acc-litware",
    accountName: "Litware Collab",
    domain: "litware.example",
    lastInteraction: "Sep 3",
    phone: "+1 (415) 555-0151",
  },
  {
    id: "con-9",
    name: "Maelle Roux",
    email: "maelle.roux@tailspin.example",
    jobTitle: "Director, Flight Systems",
    accountId: "acc-tailspin",
    accountName: "Tailspin Cloud",
    domain: "tailspin.example",
    lastInteraction: "Jun 19",
    phone: "+1 (415) 555-0133",
  },
];

export const INITIAL_ACTIVITIES: CrmActivity[] = [
  {
    id: "act-1",
    accountId: "acc-northwind",
    type: "meeting",
    title: "Executive sponsor alignment",
    actor: "Leon Brooks",
    timestamp: "Today, 8:15 AM",
    summary: "Reviewed security posture and Q4 deployment milestones with Soren Blake.",
  },
  {
    id: "act-2",
    accountId: "acc-contoso",
    type: "email",
    title: "MSA redlines returned",
    actor: "Maya Chen",
    timestamp: "Yesterday, 1:40 PM",
    summary: "Legal approved standard DPA; awaiting final signature on order form.",
  },
  {
    id: "act-3",
    accountId: "acc-fabrikam",
    type: "call",
    title: "Pricing & seat tiering call",
    actor: "Maya Chen",
    timestamp: "Sep 14, 4:05 PM",
    summary: "Confirmed 250 enterprise seats with annual billing.",
  },
  {
    id: "act-4",
    accountId: "acc-adventure",
    type: "meeting",
    title: "Grid telemetry demo",
    actor: "Maya Chen",
    timestamp: "Today, 10:42 AM",
    summary: "Walked through real-time alerting and role-based access controls.",
  },
];

export function formatCurrencyK(valueK: number): string {
  if (valueK >= 1000) {
    const m = valueK / 1000;
    return `$${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `$${valueK}K`;
}

const HUES = ["210", "260", "330", "25", "160", "195"];
export function toCrmPerson(name: string, email = "") {
  const parts = name.trim().split(/\s+/);
  const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
  const hash = name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return { id: name, name, initials, email, hue: HUES[hash % HUES.length] };
}

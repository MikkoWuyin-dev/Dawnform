/* Demo fixtures — original names and copy; layout follows the public Dashboard preview. */

export type Person = {
  id: string;
  initials: string;
  name: string;
  email: string;
  hue: string;
};

export const people: Record<string, Person> = {
  km: { id: "km", initials: "NR", name: "Nadia Rahman", email: "nadia@dawnform.example", hue: "#7c6cf0" },
  js: { id: "js", initials: "TB", name: "Tomas Beck", email: "tomas@dawnform.example", hue: "#38bdf8" },
  sj: { id: "sj", initials: "PN", name: "Priya Nair", email: "priya@dawnform.example", hue: "#34d399" },
  ed: { id: "ed", initials: "EM", name: "Elias Moreno", email: "elias@dawnform.example", hue: "#fb7185" },
  at: { id: "at", initials: "SL", name: "Sofia Lindqvist", email: "sofia@dawnform.example", hue: "#fbbf24" },
  mw: { id: "mw", initials: "JW", name: "Jonas Weber", email: "jonas@dawnform.example", hue: "#a78bfa" },
};

export const currentUser = people.km;

/* ------------------------------- dashboard ------------------------------- */

export const salesSeries = [
  { month: "Jan", revenue: 12400, expenses: 4200 },
  { month: "Feb", revenue: 15800, expenses: 5100 },
  { month: "Mar", revenue: 14200, expenses: 4600 },
  { month: "Apr", revenue: 19600, expenses: 6200 },
  { month: "May", revenue: 22100, expenses: 6800 },
  { month: "Jun", revenue: 18400, expenses: 5900 },
  { month: "Jul", revenue: 24800, expenses: 7400 },
  { month: "Aug", revenue: 23200, expenses: 7100 },
  { month: "Sep", revenue: 26400, expenses: 7900 },
  { month: "Oct", revenue: 24100, expenses: 7300 },
  { month: "Nov", revenue: 28441, expenses: 8100 },
  { month: "Dec", revenue: 31200, expenses: 8900 },
];

export const salesRanges = [
  { id: "2m", label: "Last 2 months" },
  { id: "4m", label: "Last 4 months" },
  { id: "6m", label: "Last 6 months" },
  { id: "12m", label: "Full year" },
];

export const trafficSplit = [
  { name: "Organic", value: 148_400, color: "var(--accent)" },
  { name: "Paid Ads", value: 83_456, color: "var(--chart-2)" },
];

export const employees = [
  { id: "4586936", person: people.at, role: "Product Manager", type: "Employee" },
  { id: "4586937", person: people.ed, role: "Senior Designer", type: "Employee" },
  { id: "4586933", person: people.js, role: "Chief Technology Officer", type: "Employee" },
  { id: "4586932", person: people.km, role: "Chief Executive Officer", type: "Employee" },
  { id: "4586935", person: people.mw, role: "VP of Engineering", type: "Employee" },
  { id: "4586934", person: people.sj, role: "Chief Marketing Officer", type: "Employee" },
];

/* -------------------------------- orders --------------------------------- */

export type OrderStatus = "Paid" | "Pending" | "Refunded" | "Failed";

export const orders: {
  id: string;
  person: Person;
  status: OrderStatus;
  total: string;
  date: string;
}[] = [
  { id: "#ORD-73104", person: people.km, status: "Paid", total: "$1,284.50", date: "Nov 25, 2026" },
  { id: "#ORD-73103", person: people.js, status: "Pending", total: "$429.00", date: "Nov 23, 2026" },
  { id: "#ORD-73102", person: people.sj, status: "Refunded", total: "$99.00", date: "Nov 19, 2026" },
  { id: "#ORD-73101", person: people.ed, status: "Paid", total: "$2,495.00", date: "Nov 6, 2026" },
  { id: "#ORD-73100", person: people.at, status: "Failed", total: "$312.90", date: "Nov 2, 2026" },
  { id: "#ORD-73099", person: people.mw, status: "Paid", total: "$1,860.00", date: "Oct 21, 2026" },
  { id: "#ORD-73098", person: people.at, status: "Paid", total: "$742.25", date: "Oct 14, 2026" },
  { id: "#ORD-73097", person: people.ed, status: "Refunded", total: "$158.00", date: "Oct 3, 2026" },
  { id: "#ORD-73096", person: people.km, status: "Paid", total: "$3,120.00", date: "Sep 24, 2026" },
  { id: "#ORD-73095", person: people.js, status: "Paid", total: "$640.00", date: "Sep 11, 2026" },
  { id: "#ORD-73094", person: people.sj, status: "Failed", total: "$89.00", date: "Aug 30, 2026" },
  { id: "#ORD-73093", person: people.mw, status: "Paid", total: "$1,075.00", date: "Aug 8, 2026" },
  { id: "#ORD-73092", person: people.at, status: "Paid", total: "$2,940.00", date: "Jul 17, 2026" },
  { id: "#ORD-73091", person: people.ed, status: "Pending", total: "$515.00", date: "Jun 29, 2026" },
  { id: "#ORD-73090", person: people.js, status: "Paid", total: "$1,220.00", date: "May 12, 2026" },
  { id: "#ORD-73089", person: people.sj, status: "Paid", total: "$398.00", date: "Mar 5, 2026" },
];

export const orderStatuses: OrderStatus[] = ["Paid", "Pending", "Refunded", "Failed"];

/* -------------------------------- tracker -------------------------------- */

export type Task = {
  id: string;
  title: string;
  description: string;
  column: "todo" | "progress" | "done";
  tag: string;
  due: string;
  subtasks: [number, number];
  assignees: Person[];
};

export const tasks: Task[] = [
  {
    id: "t1",
    title: "Rework invite acceptance",
    description: "Trace the invite path and remove the duplicate loading state.",
    column: "todo",
    tag: "Engineering",
    due: "Dec 12",
    subtasks: [1, 4],
    assignees: [people.js, people.ed],
  },
  {
    id: "t2",
    title: "Align empty states",
    description: "Give every filterable list the same empty-state pattern.",
    column: "todo",
    tag: "Design",
    due: "Dec 10",
    subtasks: [0, 3],
    assignees: [people.km],
  },
  {
    id: "t3",
    title: "Validate sign-up inline",
    description: "Show field-level errors without waiting for submit.",
    column: "progress",
    tag: "Frontend",
    due: "Dec 8",
    subtasks: [3, 7],
    assignees: [people.sj],
  },
  {
    id: "t4",
    title: "Draft the roadmap brief",
    description: "Write user stories for the next quarterly planning pass.",
    column: "progress",
    tag: "Product",
    due: "Dec 5",
    subtasks: [2, 5],
    assignees: [people.at, people.mw],
  },
  {
    id: "t5",
    title: "Move the token set to v3",
    description: "Renamed the token set and removed the deprecated aliases.",
    column: "done",
    tag: "Design",
    due: "Nov 28",
    subtasks: [6, 6],
    assignees: [people.ed],
  },
];

export const columns = [
  { id: "todo", label: "To Do" },
  { id: "progress", label: "In Progress" },
  { id: "done", label: "Completed" },
] as const;

/* ------------------------------- analytics ------------------------------- */

export const analyticsKpis = [
  { label: "Sessions", value: "84,210", delta: 14, positive: true },
  { label: "Unique users", value: "47,382", delta: 6, positive: true },
  { label: "Bounce rate", value: "41.3%", delta: -2.1, positive: true },
  { label: "Avg. session", value: "3m 42s", delta: 12, positive: true },
];

export const sessionsSeries = [
  { day: "Nov 1", sessions: 2400, users: 1500 },
  { day: "Nov 4", sessions: 2800, users: 1750 },
  { day: "Nov 7", sessions: 2600, users: 1620 },
  { day: "Nov 10", sessions: 3100, users: 1900 },
  { day: "Nov 13", sessions: 3450, users: 2100 },
  { day: "Nov 16", sessions: 3200, users: 2010 },
  { day: "Nov 19", sessions: 3800, users: 2350 },
  { day: "Nov 22", sessions: 4100, users: 2600 },
  { day: "Nov 25", sessions: 3950, users: 2480 },
  { day: "Nov 28", sessions: 4400, users: 2790 },
];

export const devices = [
  { name: "Mobile", sessions: "52.3k", percent: 62 },
  { name: "Desktop", sessions: "27.2k", percent: 32 },
  { name: "Tablet", sessions: "4.7k", percent: 6 },
];

export const channels = [
  { name: "Organic search", sessions: "31,480", percent: 37 },
  { name: "Direct", sessions: "22,140", percent: 26 },
  { name: "Referral", sessions: "13,610", percent: 16 },
  { name: "Paid social", sessions: "10,290", percent: 12 },
  { name: "Email", sessions: "6,690", percent: 9 },
];

export const topPages = [
  { path: "/", views: "18,420", time: "4m 44s", bounce: "32.4%", trend: 12.4 },
  { path: "/pricing", views: "9,840", time: "3m 18s", bounce: "44.8%", trend: 8.2 },
  { path: "/blog/getting-started", views: "7,210", time: "6m 52s", bounce: "28.1%", trend: 21.6 },
  { path: "/signup", views: "6,520", time: "2m 38s", bounce: "52.3%", trend: 3.1 },
  { path: "/docs/getting-started", views: "5,890", time: "5m 26s", bounce: "34.7%", trend: 15.0 },
  { path: "/changelog", views: "4,230", time: "4m 27s", bounce: "38.2%", trend: 0.4 },
];

export const provinces = [
  "Ontario",
  "Quebec",
  "British Columbia",
  "Alberta",
  "Manitoba",
  "Saskatchewan",
  "Nova Scotia",
];

export const currencies = [
  "CAD - Canadian Dollar",
  "USD - US Dollar",
  "EUR - Euro",
  "GBP - British Pound",
  "MXN - Mexican Peso",
];

export const faqs = [
  {
    q: "How do I change my plan?",
    a: "Open Settings, then Billing, then Change plan. The new rate starts on your next renewal date.",
  },
  {
    q: "Is two-factor authentication available?",
    a: "Yes. Open Settings, then Security, and follow the enrolment prompts.",
  },
  {
    q: "Can I close my workspace?",
    a: "Yes. Open Settings, then General, then Close workspace. Data is retained for 30 days before it is purged.",
  },
  {
    q: "How do I add a teammate?",
    a: "Open Settings, then Team, then Invite. They will receive an email with a join link.",
  },
];

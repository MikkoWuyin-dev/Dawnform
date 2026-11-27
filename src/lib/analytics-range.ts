/**
 * Range-aware analytics data.
 *
 * The 7D / 30D / 90D / 12M tabs used to change only the caption. This module generates a
 * deterministic two-year daily history and then *buckets* it per range, so every KPI,
 * delta and chart series is computed from the days actually in the window.
 *
 * Deltas compare against the immediately preceding window of the same length, which is why
 * 730 days are generated rather than 365.
 */

export type Range = "7D" | "30D" | "90D" | "12M";
export const RANGES: Range[] = ["7D", "30D", "90D", "12M"];

const DAYS = 730;
const END = new Date("2026-11-25T00:00:00Z"); // fixed so builds are reproducible

type Day = {
  date: Date;
  sessions: number;
  users: number;
  revenue: number;
  target: number;
  orders: number;
  aov: number;
  bounce: number; // %
  seconds: number; // avg session length
};

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDays(): Day[] {
  const rand = mulberry32(424242);
  const out: Day[] = [];

  for (let i = DAYS - 1; i >= 0; i--) {
    const date = new Date(END);
    date.setUTCDate(END.getUTCDate() - i);

    const dow = date.getUTCDay();
    const weekend = dow === 0 || dow === 6;
    const progress = (DAYS - i) / DAYS; // 0 → 1 over the two years
    const growth = 0.72 + progress * 0.55; // steady year-over-year growth
    const noise = 0.88 + rand() * 0.24;
    const seasonal = 1 + Math.sin((date.getUTCMonth() + date.getUTCDate() / 30) * 0.9) * 0.09;

    const sessions = Math.round((weekend ? 2100 : 3400) * growth * noise * seasonal);
    const users = Math.round(sessions * (0.55 + rand() * 0.06));
    const orders = Math.round(sessions * (0.032 + rand() * 0.008));
    const aov = Math.round(84 + rand() * 18);
    const revenue = orders * aov;
    const target = Math.round(orders * (78 + rand() * 8));

    out.push({
      date,
      sessions,
      users,
      revenue,
      target,
      orders,
      aov,
      bounce: 38 + rand() * 8,
      seconds: 185 + rand() * 60,
    });
  }

  return out;
}

const ALL_DAYS = buildDays();

const RANGE_DAYS: Record<Range, number> = { "7D": 7, "30D": 30, "90D": 90, "12M": 365 };
/** Buckets keep the x-axis readable: 365 daily ticks would be a smear. */
const RANGE_BUCKET: Record<Range, number> = { "7D": 1, "30D": 3, "90D": 7, "12M": 30 };

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const avg = (list: number[]) => (list.length ? sum(list) / list.length : 0);

function labelFor(date: Date, range: Range) {
  if (range === "7D") {
    return date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  }
  if (range === "12M") {
    return date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function bucketize(days: Day[], size: number, range: Range) {
  // Fixed 30-day chunks over a year give 13 buckets with a repeated month label,
  // so 12M groups by calendar month and drops the partial leading month instead.
  if (range === "12M") {
    const byMonth = new Map<string, Day[]>();
    for (const day of days) {
      const key = `${day.date.getUTCFullYear()}-${String(day.date.getUTCMonth()).padStart(2, "0")}`;
      const bucket = byMonth.get(key);
      if (bucket) bucket.push(day);
      else byMonth.set(key, [day]);
    }

    const months = [...byMonth.values()].map((group) => ({
      label: group[0].date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      days: group,
    }));

    return months.length > 12 && months[0].days.length < 20 ? months.slice(1) : months;
  }

  const buckets: { label: string; days: Day[] }[] = [];
  for (let i = 0; i < days.length; i += size) {
    const chunk = days.slice(i, i + size);
    buckets.push({ label: labelFor(chunk[0].date, range), days: chunk });
  }
  return buckets;
}

function windowFor(range: Range, offsetBack = 0) {
  const len = RANGE_DAYS[range];
  const end = ALL_DAYS.length - offsetBack * len;
  return ALL_DAYS.slice(Math.max(0, end - len), end);
}

const CHANNELS = ["Organic search", "Direct", "Referral", "Paid ads", "Social"] as const;
const CHANNEL_WEIGHTS = [0.41, 0.25, 0.16, 0.11, 0.07];

const SEGMENTS = [
  { segment: "Enterprise", weight: 0.45 },
  { segment: "Mid-market", weight: 0.29 },
  { segment: "SMB", weight: 0.17 },
  { segment: "Self-serve", weight: 0.09 },
];
const REGIONS = ["North America", "EMEA", "APAC"];

const pctDelta = (current: number, previous: number) =>
  previous === 0 ? 0 : Math.round(((current - previous) / previous) * 1000) / 10;

export const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n.toLocaleString("en-US");

const duration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${String(s).padStart(2, "0")}s`;
};

export type RangeData = ReturnType<typeof buildRangeData>;

export function buildRangeData(range: Range) {
  const days = windowFor(range);
  const prev = windowFor(range, 1);
  const bucket = RANGE_BUCKET[range];

  const buckets = bucketize(days, bucket, range);

  const series = buckets.map((b) => {
    const revenue = sum(b.days.map((d) => d.revenue));
    const target = sum(b.days.map((d) => d.target));
    return { label: b.label, revenue, target };
  });

  // Keep one row per bucket so the CSV's Orders/AOV columns line up with Revenue.
  const ordersComposed = buckets.map((b) => ({
    label: b.label,
    orders: sum(b.days.map((d) => d.orders)),
    aov: Math.round(avg(b.days.map((d) => d.aov))),
  }));

  const sessions = sum(days.map((d) => d.sessions));
  const users = sum(days.map((d) => d.users));
  const revenue = sum(days.map((d) => d.revenue));
  const orders = sum(days.map((d) => d.orders));
  const aov = Math.round(avg(days.map((d) => d.aov)));
  const bounce = avg(days.map((d) => d.bounce));
  const seconds = avg(days.map((d) => d.seconds));

  const prevSessions = sum(prev.map((d) => d.sessions));
  const prevUsers = sum(prev.map((d) => d.users));
  const prevRevenue = sum(prev.map((d) => d.revenue));
  const prevOrders = sum(prev.map((d) => d.orders));
  const prevAov = avg(prev.map((d) => d.aov));
  const prevBounce = avg(prev.map((d) => d.bounce));
  const prevSeconds = avg(prev.map((d) => d.seconds));

  const channels = CHANNELS.map((name, i) => ({
    name,
    value: Math.round(sessions * CHANNEL_WEIGHTS[i]),
  }));

  const segments = SEGMENTS.flatMap((seg, segmentIndex) =>
    REGIONS.map((region, ri) => ({
      name: region,
      size: Math.round((revenue * seg.weight * (ri === 0 ? 0.48 : ri === 1 ? 0.32 : 0.2)) / 1000) * 1000,
      segment: seg.segment,
      segmentIndex,
    })),
  );

  return {
    range,
    series,
    ordersComposed,
    channels,
    segments,
    totals: {
      revenue,
      sessions,
      users,
      orders,
      aov,
      bounce,
      seconds,
    },
    delta: {
      revenue: pctDelta(revenue, prevRevenue),
      sessions: pctDelta(sessions, prevSessions),
      users: pctDelta(users, prevUsers),
      orders: pctDelta(orders, prevOrders),
      aov: pctDelta(aov, prevAov),
      bounce: pctDelta(bounce, prevBounce),
      seconds: pctDelta(seconds, prevSeconds),
    },
    kpis: [
      { label: "Sessions", value: compact(sessions), delta: pctDelta(sessions, prevSessions) },
      { label: "Unique users", value: compact(users), delta: pctDelta(users, prevUsers) },
      { label: "Bounce rate", value: `${bounce.toFixed(1)}%`, delta: pctDelta(bounce, prevBounce) },
      { label: "Avg. session", value: duration(seconds), delta: pctDelta(seconds, prevSeconds) },
    ],
    rangeLabel: range === "12M" ? "last 12 months" : `last ${RANGE_DAYS[range]} days`,
  };
}

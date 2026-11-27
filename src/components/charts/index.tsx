import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  featureAdoption,
  goalCompletion,
  retentionCohorts,
  spendVsRevenue,
} from "../../data/chart-data";
import type { Range, RangeData } from "../../lib/analytics-range";
import { axisStyle, ChartTooltip, chartPalette } from "./chart-frame";

const money = (v: number | string) => `$${Number(v).toLocaleString()}`;
const num = (v: number | string) => Number(v).toLocaleString();
const pct = (v: number | string) => `${Number(v)}%`;

/* Deterministic per-range data so every chart reacts to the range picker.
   30D reproduces the current static demo data; other ranges regenerate. */
function bucketed(range: Range, weeks: number) {
  const r = mulberry32(`retention-${range}`);
  const out = [];
  let cur = 100, prev = 100;
  for (let i = 0; i < weeks; i++) {
    cur = Math.min(100, Math.round(cur * (0.82 + r() * 0.16)));
    prev = Math.min(100, Math.round(prev * (0.80 + r() * 0.14)));
    out.push({ week: `W${i + 1}`, current: cur, previous: prev });
  }
  return out;
}
function mulberry32(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
  let x = h || 1;
  return () => {
    x = (x + 0x6d2b79f5 + 0x9e3779b9) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (x >>> 7), 61 | x)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 1 ── AREA ────────────────────────────────────────────────────────────── */
export type SeriesMode = "both" | "actual" | "target";

export function RevenueArea({
  data,
  mode = "both",
}: {
  data: RangeData["series"];
  mode?: SeriesMode;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="suiteRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chartPalette[0]} stopOpacity={0.32} />
            <stop offset="100%" stopColor={chartPalette[0]} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" {...axisStyle} dy={6} />
        <YAxis {...axisStyle} tickFormatter={(v: number) => `${v / 1000}k`} width={46} />
        <Tooltip
          content={<ChartTooltip formatter={money} />}
          cursor={{ stroke: chartPalette[0], strokeOpacity: 0.35, strokeDasharray: "4 4" }}
        />
        {mode !== "target" && (
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke={chartPalette[0]}
            strokeWidth={2.2}
            fill="url(#suiteRevenue)"
          />
        )}
        {mode !== "actual" && (
          <Area
            type="monotone"
            dataKey="target"
            name="Target"
            stroke={chartPalette[2]}
            strokeWidth={1.6}
            strokeDasharray="5 4"
            fill="transparent"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* 2 ── BAR ─────────────────────────────────────────────────────────────── */
export function ChannelBars({ data }: { data: RangeData["channels"] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }} barSize={30}>
        <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="name" {...axisStyle} dy={6} interval={0} tickFormatter={(v: string) => v.split(" ")[0]} />
        <YAxis {...axisStyle} tickFormatter={(v: number) => `${v / 1000}k`} width={46} />
        <Tooltip content={<ChartTooltip formatter={num} />} cursor={{ fill: "var(--surface-secondary)" }} />
        <Bar dataKey="value" name="Sessions" radius={[6, 6, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={chartPalette[i % chartPalette.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 3 ── LINE ────────────────────────────────────────────────────────────── */

/**
 * One source of truth for the retention buckets, so the card headline is
 * derived from the exact series the chart draws instead of a pinned literal.
 */
export function retentionSeries(range: Range = "30D") {
  return range === "30D"
    ? retentionCohorts
    : bucketed(range, range === "7D" ? 7 : range === "90D" ? 13 : 12);
}

export function RetentionLines({ range = "30D" }: { range?: Range }) {
  const data = retentionSeries(range);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="week" {...axisStyle} dy={6} />
        <YAxis {...axisStyle} width={44} tickFormatter={(v: number) => `${v}%`} />
        <Tooltip content={<ChartTooltip formatter={pct} />} cursor={{ stroke: "var(--border)" }} />
        <Line
          type="monotone"
          dataKey="current"
          name="This cohort"
          stroke={chartPalette[0]}
          strokeWidth={2.2}
          dot={{ r: 2.5, fill: chartPalette[0], strokeWidth: 0 }}
          activeDot={{ r: 4 }}
        />
        <Line
          type="monotone"
          dataKey="previous"
          name="Previous cohort"
          stroke={chartPalette[2]}
          strokeWidth={1.8}
          strokeDasharray="5 4"
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* 4 ── DONUT ───────────────────────────────────────────────────────────── */
export function TrafficDonut({ data }: { data: RangeData["channels"] }) {
  const total = data.reduce((sum, c) => sum + c.value, 0);
  const totalLabel =
    total >= 1_000_000 ? `${(total / 1_000_000).toFixed(2)}M` : `${(total / 1000).toFixed(1)}k`;
  return (
    <div className="relative h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip content={<ChartTooltip formatter={num} />} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="94%"
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell key={entry.name} fill={chartPalette[i % chartPalette.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xl font-semibold tabular-nums tracking-tight">
          {totalLabel}
        </p>
        <p className="text-xs text-muted">Sessions</p>
      </div>
    </div>
  );
}

/* 5 ── RADAR ───────────────────────────────────────────────────────────── */
export function AdoptionRadar({ range = "30D" }: { range?: Range }) {
  const data = range === "30D" ? featureAdoption : adoptionFor(range);
  function adoptionFor(r: Range) {
    const rr = mulberry32(`adoption-${r}`);
    const features = ["Dashboards", "Reports", "Alerts", "API", "Exports", "Sharing"];
    return features.map((f) => ({
      feature: f,
      you: Math.round(40 + rr() * 55),
      market: Math.round(35 + rr() * 50),
    }));
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="feature" tick={{ fontSize: 12, fill: "var(--muted)" }} />
        <Tooltip content={<ChartTooltip formatter={pct} />} />
        <Radar
          name="Your workspace"
          dataKey="you"
          stroke={chartPalette[0]}
          fill={chartPalette[0]}
          fillOpacity={0.28}
        />
        <Radar
          name="Market average"
          dataKey="market"
          stroke={chartPalette[3]}
          fill={chartPalette[3]}
          fillOpacity={0.14}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/* 6 ── RADIAL ──────────────────────────────────────────────────────────── */
export function GoalsRadial({ range = "30D" }: { range?: Range }) {
  const data = range === "30D" ? goalCompletion : goalsFor(range);
  function goalsFor(r: Range) {
    const gr = mulberry32(`goals-${r}`);
    return [
      { name: "Onboarding", value: Math.round(60 + gr() * 35), fill: "var(--chart-1)" },
      { name: "Activation", value: Math.round(45 + gr() * 35), fill: "var(--chart-2)" },
      { name: "Retention", value: Math.round(30 + gr() * 35), fill: "var(--chart-3)" },
    ];
  }
  const average = Math.round(data.reduce((s, g) => s + g.value, 0) / data.length);
  return (
    <div className="relative h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          data={data}
          innerRadius="42%"
          outerRadius="100%"
          startAngle={90}
          endAngle={-270}
          barSize={14}
        >
          <Tooltip content={<ChartTooltip formatter={pct} />} />
          <RadialBar dataKey="value" background={{ fill: "var(--surface-secondary)" }} cornerRadius={8} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-semibold tabular-nums tracking-tight">{average}%</p>
        <p className="text-xs text-muted">Goal avg.</p>
      </div>
    </div>
  );
}

/* 7 ── SCATTER ─────────────────────────────────────────────────────────── */
/** Same idea as `retentionSeries`: the plotted points are the card's inputs. */
export function spendSeries(range: Range = "30D") {
  if (range === "30D") return spendVsRevenue;
  const sr = mulberry32(`spend-${range}`);
  const segments = ["Enterprise", "Mid-market", "SMB", "Self-serve"];
  const out: { spend: number; revenue: number; segment: string; size: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const spend = 0.3 + sr() * 4;
    out.push({
      spend: Math.round(spend * 10) / 10,
      revenue: Math.round((spend * (3.5 + sr() * 2)) * 10) / 10,
      segment: segments[i % segments.length],
      size: 50 + Math.round(sr() * 270),
    });
  }
  return out;
}

export function SpendScatter({ range = "30D" }: { range?: Range }) {
  const data = spendSeries(range);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" />
        <XAxis
          type="number"
          dataKey="spend"
          name="Spend"
          unit="k"
          {...axisStyle}
          dy={6}
          tickFormatter={(v: number) => `$${v}k`}
        />
        <YAxis
          type="number"
          dataKey="revenue"
          name="Revenue"
          {...axisStyle}
          width={48}
          tickFormatter={(v: number) => `$${v}k`}
        />
        <ZAxis type="number" dataKey="size" range={[60, 320]} />
        <Tooltip content={<ChartTooltip formatter={(v, n) => (n === "Deals" ? String(v) : `$${v}k`)} />} />
        <Scatter name="Deals" data={data} fill={chartPalette[0]} fillOpacity={0.55} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/* 8 ── COMPOSED ────────────────────────────────────────────────────────── */
export function OrdersComposed({ data }: { data: RangeData["ordersComposed"] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" {...axisStyle} dy={6} />
        <YAxis yAxisId="orders" {...axisStyle} width={44} />
        <YAxis
          yAxisId="aov"
          orientation="right"
          {...axisStyle}
          width={40}
          tickFormatter={(v: number) => `$${v}`}
        />
        <Tooltip content={<ChartTooltip formatter={(v, n) => (n === "AOV" ? `$${v}` : num(v))} />} />
        <Bar yAxisId="orders" dataKey="orders" name="Orders" fill={chartPalette[0]} radius={[6, 6, 0, 0]} barSize={38} />
        <Line
          yAxisId="aov"
          type="monotone"
          dataKey="aov"
          name="AOV"
          stroke={chartPalette[3]}
          strokeWidth={2}
          dot={{ r: 2.5, fill: chartPalette[3], strokeWidth: 0 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/* 9 ── TREEMAP ─────────────────────────────────────────────────────────── */
type TreemapCellProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  value?: number;
  depth?: number;
  index?: number;
  segmentIndex?: number;
};

function TreemapCell({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  name,
  value,
  segmentIndex,
  index = 0,
}: TreemapCellProps) {
  const color = chartPalette[(segmentIndex ?? index) % chartPalette.length];
  // Soft fills on the card surface keep labels legible in every skin.
  const fill = `color-mix(in oklab, ${color} 26%, var(--surface))`;
  // 12px semibold averages ~6.6px/char, and the ellipsis costs a full char — a
  // tighter budget is what let names spill past the rect edge on /analytics.
  const showLabel = width > 56 && height > 28;
  const inner = Math.max(0, width - 20);
  const maxChars = Math.max(3, Math.floor(inner / 6.6));
  const label =
    name && name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : (name ?? "");

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={Math.max(width - 3, 0)}
        height={Math.max(height - 3, 0)}
        rx={8}
        style={{ fill, stroke: "var(--surface)", strokeWidth: 3 }}
      />
      {showLabel && (
        <>
          <text
            x={x + 10}
            y={y + 19}
            style={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
          >
            {label}
          </text>
          {height > 54 && value !== undefined && (
            <text x={x + 10} y={y + 34} style={{ fill: "var(--muted)", fontSize: 12 }}>
              ${Math.round(value / 1000)}k
            </text>
          )}
        </>
      )}
    </g>
  );
}

export function SegmentTreemap({ data }: { data: RangeData["segments"] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <Treemap
        data={data}
        dataKey="size"
        aspectRatio={4 / 3}
        stroke="var(--surface)"
        content={<TreemapCell />}
        isAnimationActive={false}
      />
    </ResponsiveContainer>
  );
}

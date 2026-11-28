import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button, Table } from "@heroui/react";
import { Segmented } from "../components/segmented";
import { ChartCard, chartPalette } from "../components/charts/chart-frame";
import {
  type SeriesMode,
  retentionSeries,
  spendSeries,
  AdoptionRadar,
  ChannelBars,
  GoalsRadial,
  OrdersComposed,
  RetentionLines,
  RevenueArea,
  SegmentTreemap,
  SpendScatter,
  TrafficDonut,
} from "../components/charts";
import { KpiCard, SectionCard } from "../components/widgets";
import { topPages } from "../data/mock";
import { goalCompletion } from "../components/charts/chart-data";
import { buildRangeData, compact, RANGES, type Range } from "../lib/analytics-range";
import { downloadCsv } from "../lib/csv";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>("30D");
  const [seriesMode, setSeriesMode] = useState<SeriesMode>("both");
  const data = useMemo(() => buildRangeData(range), [range]);

  /** Treat sub-0.1% movement as flat so the tile shows a dash, not "↗ 0%". */
  const delta = (value: number) => (Math.abs(value) < 0.1 ? null : value);

  // The two cards whose data is not in `data` still read from the same series
  // their chart draws, so a headline can never drift from its plot.
  const retention = retentionSeries(range);
  const lastRetention = retention[retention.length - 1];
  const retentionDelta =
    (lastRetention.current - lastRetention.previous) / lastRetention.previous * 100;
  const spend = spendSeries(range);
  const spendTotal = spend.reduce((sum, p) => sum + p.spend, 0);
  const spendRevenue = spend.reduce((sum, p) => sum + p.revenue, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          ariaLabel="Analytics date range"
          options={RANGES.map((r) => ({ id: r, label: r, title: `Show the last ${r}` }))}
          value={range}
          onChange={(id) => setRange(id as Range)}
        />
        <Button
          size="sm"
          variant="secondary"
          onPress={() =>
            downloadCsv(
              `analytics-${range.toLowerCase()}.csv`,
              ["Bucket", "Revenue", "Target", "Orders", "AOV"],
              data.series.map((point, i) => [
                point.label,
                point.revenue,
                point.target,
                data.ordersComposed[i]?.orders ?? "",
                data.ordersComposed[i]?.aov ?? "",
              ]),
            )
          }
        >
          <Download className="size-3.5" /> Export
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.kpis.map((k) => (
          <KpiCard
            key={k.label}
            label={k.label}
            value={k.value}
            delta={delta(k.delta)}
            goodWhenUp={k.label !== "Bounce rate"}
            hint={data.rangeLabel}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          className="lg:col-span-2"
          title="Revenue vs target"
          description={`Area · ${data.rangeLabel} · ${data.series.length} buckets`}
          kpi={money(data.totals.revenue)}
          delta={delta(data.delta.revenue)}
          deltaLabel="vs. previous period"
          legend={[
            ...(seriesMode !== "target" ? [{ label: "Revenue", color: chartPalette[0] }] : []),
            ...(seriesMode !== "actual" ? [{ label: "Target", color: chartPalette[2] }] : []),
          ]}
          actions={
            <Segmented
              ariaLabel="Series shown on the chart"
              options={[
                { id: "both", label: "Both" },
                { id: "actual", label: "Actual" },
                { id: "target", label: "Target" },
              ]}
              value={seriesMode}
              onChange={(id) => setSeriesMode(id as SeriesMode)}
            />
          }
          height={260}
        >
          <RevenueArea data={data.series} mode={seriesMode} />
        </ChartCard>

        <ChartCard
          title="Sessions by channel"
          description={`Bar · acquisition mix · ${data.rangeLabel}`}
          kpi={compact(data.totals.sessions)}
          delta={delta(data.delta.sessions)}
        >
          <ChannelBars data={data.channels} />
        </ChartCard>

        <ChartCard
          title="Traffic split"
          description="Donut · share of sessions"
          legend={data.channels.map((c, i) => ({ label: c.name, color: chartPalette[i] }))}
        >
          <TrafficDonut data={data.channels} />
        </ChartCard>

        <ChartCard
          title="Cohort retention"
          description={`Line · week-over-week return rate · ${range}`}
          kpi={`${lastRetention.current}%`}
          delta={delta(Math.round(retentionDelta * 10) / 10)}
          deltaLabel={`${lastRetention.week} vs. previous cohort`}
          legend={[
            { label: "This cohort", color: chartPalette[0] },
            { label: "Previous", color: chartPalette[2] },
          ]}
        >
          <RetentionLines range={range} />
        </ChartCard>

        <ChartCard
          title="Feature adoption"
          description="Radar · workspace vs. market"
          legend={[
            { label: "Your workspace", color: chartPalette[0] },
            { label: "Market average", color: chartPalette[3] },
          ]}
        >
          <AdoptionRadar range={range} />
        </ChartCard>

        <ChartCard
          title="Goal completion"
          description="Radial · onboarding funnel"
          legend={goalCompletion.map((g) => ({ label: g.name, color: g.fill }))}
        >
          <GoalsRadial range={range} />
        </ChartCard>

        <ChartCard
          title="Spend vs revenue"
          description={`Scatter · bubble size = deals · ${range}`}
          kpi={`${(spendRevenue / spendTotal).toFixed(1)}×`}
          deltaLabel={`revenue ÷ spend across ${spend.length} segments`}
        >
          <SpendScatter range={range} />
        </ChartCard>

        <ChartCard
          className="lg:col-span-2"
          title="Orders & average order value"
          description={`Composed · bars = orders, line = AOV · ${data.rangeLabel}`}
          kpi={compact(data.totals.orders)}
          delta={delta(data.delta.orders)}
          deltaLabel="orders"
          legend={[
            { label: "Orders", color: chartPalette[0] },
            { label: "AOV", color: chartPalette[3] },
          ]}
        >
          <OrdersComposed data={data.ordersComposed} />
        </ChartCard>

        <ChartCard
          className="lg:col-span-2"
          title="Revenue by segment"
          description={`Treemap · segment → region · ${data.rangeLabel}`}
          kpi={money(data.totals.revenue)}
          delta={delta(data.delta.revenue)}
          legend={[
            { label: "Enterprise", color: chartPalette[0] },
            { label: "Mid-market", color: chartPalette[1] },
            { label: "SMB", color: chartPalette[2] },
            { label: "Self-serve", color: chartPalette[3] },
          ]}
        >
          <SegmentTreemap data={data.segments} />
        </ChartCard>
      </div>

      <SectionCard
        title="Top pages"
        description="Most-viewed pages over the selected period."
        bodyClassName="p-0 sm:p-0"
      >
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Top pages" className="min-w-[640px]">
              <Table.Header>
                <Table.Column isRowHeader>Path</Table.Column>
                <Table.Column className="text-right">Views</Table.Column>
                <Table.Column className="text-right">Avg. time</Table.Column>
                <Table.Column className="text-right">Bounce</Table.Column>
                <Table.Column className="text-right">Trend</Table.Column>
              </Table.Header>
              <Table.Body>
                {topPages.map((p) => (
                  <Table.Row key={p.path} id={p.path}>
                    <Table.Cell>
                      <span className="text-sm font-medium">{p.path}</span>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <span className="text-sm tabular-nums">{p.views}</span>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <span className="text-sm tabular-nums text-muted">{p.time}</span>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <span className="text-sm tabular-nums text-muted">{p.bounce}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span
                        className={
                          p.trend >= 10
                            ? "text-sm tabular-nums text-success-soft-foreground"
                            : "text-sm tabular-nums text-muted"
                        }
                      >
                        +{p.trend}%
                      </span>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </SectionCard>
    </div>
  );
}

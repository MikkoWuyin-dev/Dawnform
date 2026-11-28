/* oxlint-disable react/only-export-components -- the fixture's component is mounted by this entrypoint. */
import { createRoot } from "react-dom/client";
import { ThemeProvider, buildRangeData, type Range } from "@mikkowuyin-dev/dawnform";
import {
  ChannelBars,
  RetentionLines,
  RevenueArea,
  retentionSeries,
  spendSeries,
  type SeriesMode,
} from "@mikkowuyin-dev/dawnform/charts";
import "./main.css";

const range: Range = "30D";
const rangeData = buildRangeData(range);
const mode: SeriesMode = "both";

function ChartsConsumerApp() {
  const retention = retentionSeries(range);
  const spend = spendSeries(range);
  if (retention.length === 0 || spend.length === 0) {
    throw new Error("chart series helpers returned no points");
  }

  return (
    <ThemeProvider>
      <main style={{ display: "grid", gap: 24, padding: 24 }}>
        <h1>Dawnform charts entry</h1>
        <div style={{ height: 240 }}>
          <RevenueArea data={rangeData.series} mode={mode} />
        </div>
        <div style={{ height: 240 }}>
          <ChannelBars data={rangeData.channels} />
        </div>
        <div style={{ height: 240 }}>
          <RetentionLines range={range} />
        </div>
      </main>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")!).render(<ChartsConsumerApp />);

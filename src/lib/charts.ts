/**
 * Dawnform chart entry point — `@mikkowuyin-dev/dawnform/charts`.
 *
 * These components render with Recharts, which is an OPTIONAL peer dependency:
 * a consumer who only imports the main entry never needs it installed. Keeping
 * the suite on its own entry is what keeps `recharts` out of the main bundle.
 *
 * Import the stylesheet once, as for the main entry:
 *
 *     import "@mikkowuyin-dev/dawnform/styles.css";
 *     import { RevenueArea } from "@mikkowuyin-dev/dawnform/charts";
 */
export {
  AdoptionRadar,
  ChannelBars,
  GoalsRadial,
  OrdersComposed,
  RevenueArea,
  RetentionLines,
  SegmentTreemap,
  SpendScatter,
  TrafficDonut,
  retentionSeries,
  spendSeries,
  type SeriesMode,
} from "../components/charts";

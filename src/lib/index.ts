/**
 * Public Dawnform component API.
 * Import `dawnform/styles.css` once in your application entry point: the JS
 * bundle ships no CSS import, and consumers compile the stylesheet themselves.
 */
export { DataGrid, type DataGridProps } from "../components/data-grid";
export { Sheet, type SheetProps } from "../components/sheet";
export { Field, type FieldProps, type FieldControlProps } from "../components/field";
export { Notice, type NoticeProps, type NoticeVariant } from "../components/notice";
export { WorkspaceLayout, type WorkspaceLayoutProps } from "../components/workspace-layout";
export { CommandMenu, type CommandMenuItem, type CommandMenuProps } from "../components/command-menu";
export { Segmented, type SegmentedOption } from "../components/segmented";
export {
  Delta,
  EmptyState,
  KpiCard,
  ProgressRow,
  SectionCard,
  StatBlock,
} from "../components/widgets";
export { PersonAvatar, type PersonAvatarProps } from "../components/person-avatar";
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
export {
  DEFAULT_SKIN,
  skins,
  isSkinId,
  type Skin,
  type SkinId,
} from "./skins";
export { ThemeProvider, useTheme } from "./theme";
export {
  buildRangeData,
  type Range,
  type RangeData,
} from "./analytics-range";

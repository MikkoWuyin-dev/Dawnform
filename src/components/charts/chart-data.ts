/* Datasets owned by the chart suite. Plain arrays so Recharts stays dumb.
   These live inside the library tree (not src/data) because exported chart
   components use them as their 30D defaults; importing demo fixtures from
   src/data would drag app data into the published bundle. */

export const revenueByMonth = [
  { month: "Jan", revenue: 42_400, target: 38_000 },
  { month: "Feb", revenue: 39_800, target: 40_000 },
  { month: "Mar", revenue: 48_200, target: 42_000 },
  { month: "Apr", revenue: 45_100, target: 44_000 },
  { month: "May", revenue: 52_600, target: 46_000 },
  { month: "Jun", revenue: 58_300, target: 48_000 },
  { month: "Jul", revenue: 55_900, target: 50_000 },
  { month: "Aug", revenue: 62_700, target: 52_000 },
  { month: "Sep", revenue: 68_100, target: 54_000 },
  { month: "Oct", revenue: 71_400, target: 56_000 },
  { month: "Nov", revenue: 74_900, target: 58_000 },
  { month: "Dec", revenue: 81_200, target: 60_000 },
];

export const channelSplit = [
  { name: "Organic search", value: 46_800 },
  { name: "Direct", value: 28_400 },
  { name: "Referral", value: 17_900 },
  { name: "Paid ads", value: 12_600 },
  { name: "Social", value: 8_300 },
];

export const retentionCohorts = [
  { week: "W1", current: 100, previous: 100 },
  { week: "W2", current: 68, previous: 61 },
  { week: "W3", current: 54, previous: 47 },
  { week: "W4", current: 46, previous: 38 },
  { week: "W5", current: 41, previous: 32 },
  { week: "W6", current: 38, previous: 28 },
  { week: "W7", current: 35, previous: 25 },
  { week: "W8", current: 33, previous: 22 },
];

export const featureAdoption = [
  { feature: "Dashboards", you: 92, market: 74 },
  { feature: "Reports", you: 81, market: 68 },
  { feature: "Alerts", you: 64, market: 58 },
  { feature: "API", you: 58, market: 71 },
  { feature: "Exports", you: 47, market: 44 },
  { feature: "Sharing", you: 39, market: 51 },
];

export const goalCompletion = [
  { name: "Onboarding", value: 82, fill: "var(--chart-1)" },
  { name: "Activation", value: 64, fill: "var(--chart-2)" },
  { name: "Retention", value: 47, fill: "var(--chart-3)" },
];

export const spendVsRevenue = [
  { spend: 4.2, revenue: 18.4, segment: "Enterprise", size: 240 },
  { spend: 3.1, revenue: 12.9, segment: "Enterprise", size: 180 },
  { spend: 2.4, revenue: 9.8, segment: "Mid-market", size: 160 },
  { spend: 1.9, revenue: 7.1, segment: "Mid-market", size: 130 },
  { spend: 1.2, revenue: 4.6, segment: "SMB", size: 110 },
  { spend: 0.8, revenue: 3.2, segment: "SMB", size: 90 },
  { spend: 0.5, revenue: 1.7, segment: "Self-serve", size: 70 },
  { spend: 0.3, revenue: 1.1, segment: "Self-serve", size: 60 },
];

export const ordersAndAov = [
  { day: "Mon", orders: 128, aov: 84 },
  { day: "Tue", orders: 142, aov: 88 },
  { day: "Wed", orders: 176, aov: 91 },
  { day: "Thu", orders: 158, aov: 86 },
  { day: "Fri", orders: 214, aov: 96 },
  { day: "Sat", orders: 189, aov: 102 },
  { day: "Sun", orders: 132, aov: 79 },
];

export const segmentRevenue = [
  { name: "Enterprise", size: 412_000, children: [
    { name: "North America", size: 198_000 },
    { name: "EMEA", size: 132_000 },
    { name: "APAC", size: 82_000 },
  ]},
  { name: "Mid-market", size: 268_000, children: [
    { name: "North America", size: 121_000 },
    { name: "EMEA", size: 88_000 },
    { name: "APAC", size: 59_000 },
  ]},
  { name: "SMB", size: 154_000, children: [
    { name: "North America", size: 71_000 },
    { name: "EMEA", size: 48_000 },
    { name: "APAC", size: 35_000 },
  ]},
  { name: "Self-serve", size: 86_000 },
];

/** Recharts only paints leaf nodes, so flatten segment → region and keep the
 *  segment index on each leaf. That is what makes treemap colour meaningful. */
export const segmentTreemap = segmentRevenue.flatMap((segment, segmentIndex) =>
  (segment.children ?? [{ name: segment.name, size: segment.size }]).map((leaf) => ({
    name: leaf.name,
    size: leaf.size,
    segment: segment.name,
    segmentIndex,
  })),
);

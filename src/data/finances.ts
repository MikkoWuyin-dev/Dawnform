export type TransactionStatus = "Completed" | "Pending" | "Flagged";
export type TransactionType = "income" | "expense";

export type Transaction = {
  id: string;
  date: string;
  merchant: string;
  category: string;
  account: string;
  status: TransactionStatus;
  amount: number; // positive USD
  type: TransactionType;
  reference: string;
};

export const MONTHLY_CASHFLOW = [
  { month: "Jun", inflow: 142000, outflow: 88400 },
  { month: "Jul", inflow: 158000, outflow: 92100 },
  { month: "Aug", inflow: 151000, outflow: 86700 },
  { month: "Sep", inflow: 174000, outflow: 95300 },
  { month: "Oct", inflow: 189000, outflow: 101200 },
  { month: "Nov", inflow: 204000, outflow: 98600 },
];

export const EXPENSE_CATEGORIES = [
  { category: "Payroll", amount: 54200 },
  { category: "Cloud & Infra", amount: 18900 },
  { category: "Software", amount: 11400 },
  { category: "Marketing", amount: 8600 },
  { category: "Operations", amount: 5500 },
];

export const TRANSACTIONS: Transaction[] = [
  {
    id: "tx-101",
    date: "Nov 26, 2026",
    merchant: "Fabrikam Pay Payout — Enterprise",
    category: "Revenue",
    account: "Northstar Checking ··4821",
    status: "Completed",
    amount: 64500,
    type: "income",
    reference: "INV-2026-1142",
  },
  {
    id: "tx-102",
    date: "Nov 25, 2026",
    merchant: "Blue Yonder Cloud",
    category: "Cloud & Infra",
    account: "Summit Corporate ··9014",
    status: "Completed",
    amount: 12480,
    type: "expense",
    reference: "BYC-88412",
  },
  {
    id: "tx-103",
    date: "Nov 24, 2026",
    merchant: "Ledgerline Payroll",
    category: "Payroll",
    account: "Northstar Checking ··4821",
    status: "Completed",
    amount: 54200,
    type: "expense",
    reference: "PAY-2026-11B",
  },
  {
    id: "tx-104",
    date: "Nov 23, 2026",
    merchant: "Contoso Data Annual",
    category: "Cloud & Infra",
    account: "Summit Corporate ··9014",
    status: "Pending",
    amount: 6420,
    type: "expense",
    reference: "SNW-4410",
  },
  {
    id: "tx-105",
    date: "Nov 22, 2026",
    merchant: "Wingtip Design Organization",
    category: "Software",
    account: "Summit Corporate ··9014",
    status: "Completed",
    amount: 2880,
    type: "expense",
    reference: "FIG-9921",
  },
  {
    id: "tx-106",
    date: "Nov 21, 2026",
    merchant: "Northwind Labs Enterprise Retainer",
    category: "Revenue",
    account: "Northstar Checking ··4821",
    status: "Completed",
    amount: 89000,
    type: "income",
    reference: "INV-2026-1138",
  },
  {
    id: "tx-107",
    date: "Nov 19, 2026",
    merchant: "Lucerne Systems Plus",
    category: "Software",
    account: "Summit Corporate ··9014",
    status: "Completed",
    amount: 1440,
    type: "expense",
    reference: "LIN-3302",
  },
  {
    id: "tx-108",
    date: "Nov 18, 2026",
    merchant: "Brightside Ads",
    category: "Marketing",
    account: "Summit Corporate ··9014",
    status: "Flagged",
    amount: 4950,
    type: "expense",
    reference: "BSA-7719",
  },
  {
    id: "tx-109",
    date: "Nov 16, 2026",
    merchant: "Proseware Observability Pro",
    category: "Software",
    account: "Summit Corporate ··9014",
    status: "Completed",
    amount: 3920,
    type: "expense",
    reference: "DDG-5520",
  },
  {
    id: "tx-110",
    date: "Nov 14, 2026",
    merchant: "Tailspin Cloud Enterprise",
    category: "Revenue",
    account: "Northstar Checking ··4821",
    status: "Completed",
    amount: 50500,
    type: "income",
    reference: "INV-2026-1129",
  },
];

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

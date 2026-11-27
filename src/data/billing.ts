export type PlanId = "starter" | "pro" | "enterprise";

export type SaasPlan = {
  id: PlanId;
  name: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  features: string[];
  highlighted?: boolean;
};

export type AddonProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  badge?: string;
};

export type Invoice = {
  id: string;
  date: string;
  plan: string;
  amount: number;
  status: "Paid" | "Open";
};

export const SAAS_PLANS: SaasPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For small teams exploring the workspace.",
    monthlyPrice: 0,
    annualPrice: 0,
    features: ["Up to 3 team members", "500 CRM contacts", "7-day activity history", "Community support"],
  },
  {
    id: "pro",
    name: "Pro",
    description: "For growing teams running daily operations.",
    monthlyPrice: 29,
    annualPrice: 24,
    highlighted: true,
    features: [
      "Up to 25 team members",
      "Unlimited CRM deals & contacts",
      "CSV exports & custom skins",
      "Priority email support",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "For organizations requiring compliance & scale.",
    monthlyPrice: 99,
    annualPrice: 79,
    features: [
      "Unlimited team members",
      "SAML SSO & audit logs",
      "Dedicated account manager",
      "99.99% uptime SLA",
    ],
  },
];

export const ADDON_PRODUCTS: AddonProduct[] = [
  {
    id: "addon-seats",
    name: "Extra Seats (10-pack)",
    description: "Add 10 additional workspace seats to your current plan.",
    price: 49,
    unit: "/mo",
    badge: "Popular",
  },
  {
    id: "addon-sso",
    name: "Dedicated SAML SSO",
    description: "SAML 2.0 and SCIM integration for your identity provider.",
    price: 75,
    unit: "/mo",
  },
  {
    id: "addon-audit",
    name: "Audit Log Retention (1 yr)",
    description: "Exportable compliance logs retained for 365 days.",
    price: 35,
    unit: "/mo",
  },
  {
    id: "addon-sla",
    name: "Priority 24/7 SLA",
    description: "1-hour response time guarantee with dedicated chat channel.",
    price: 120,
    unit: "/mo",
  },
];

export const INVOICES: Invoice[] = [
  { id: "INV-2026-11", date: "Nov 1, 2026", plan: "Pro (Annual) + Extra Seats", amount: 73, status: "Paid" },
  { id: "INV-2026-10", date: "Oct 1, 2026", plan: "Pro (Annual) + Extra Seats", amount: 73, status: "Paid" },
  { id: "INV-2026-09", date: "Sep 1, 2026", plan: "Pro (Annual)", amount: 24, status: "Paid" },
];

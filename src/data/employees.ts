/* Deterministic dataset for the DataGrid: 240 employees, stable across renders. */

export type Employee = {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: string;
  department: "Engineering" | "Design" | "Product" | "Marketing" | "Sales" | "Support";
  type: "Employee" | "Contractor";
  status: "Active" | "On leave" | "Invited";
  salary: number;
  startDate: string; // ISO
};

const first = [
  "Nadia", "Tomas", "Priya", "Elias", "Sofia", "Jonas", "Amara", "Liam", "Fatima", "Ethan",
  "Chloé", "Mateo", "Ingrid", "Tunde", "Rosa", "Ravi", "Hana", "Owen", "Zara", "Noah",
];
const last = [
  "Rahman", "Beck", "Nair", "Moreno", "Lindqvist", "Weber", "Sharma", "Alvarez", "Tanaka", "Brown",
  "Okafor", "Murphy", "Haddad", "Wright", "Dubois", "Silva", "Larsen", "Adeyemi", "Rossi", "Patel",
];

const roles = [
  "Product Manager", "Senior Designer", "Staff Engineer", "VP of Engineering", "Chief Executive Officer",
  "Chief Technology Officer", "Chief Marketing Officer", "Data Analyst", "QA Engineer", "Support Lead",
  "Account Executive", "Growth Marketer", "Platform Engineer", "Design Systems Lead", "Recruiter",
];

const departments: Employee["department"][] = [
  "Engineering", "Design", "Product", "Marketing", "Sales", "Support",
];

/** mulberry32 — tiny seeded PRNG so the table looks identical on every load. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(): Employee[] {
  const rand = rng(20261125);
  const rows: Employee[] = [];

  for (let i = 0; i < 240; i++) {
    // Deterministic unique pairing: 20 firsts × 12 lasts = exactly 240 distinct names.
    const fn = first[i % first.length];
    const ln = last[Math.floor(i / first.length) % last.length];
    const name = `${fn} ${ln}`;
    const domain = "dawnform.example";
    const department = departments[Math.floor(rand() * departments.length)];
    const type: Employee["type"] = rand() > 0.84 ? "Contractor" : "Employee";
    const statusRoll = rand();
    const status: Employee["status"] =
      statusRoll > 0.9 ? "Invited" : statusRoll > 0.78 ? "On leave" : "Active";

    const year = 2019 + Math.floor(rand() * 7);
    const month = 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);

    rows.push({
      id: String(4586900 + i),
      name,
      email: `${fn.toLowerCase().replace(/[^a-z]/g, "")}.${ln.toLowerCase().replace(/[^a-z]/g, "")}@${domain}`,
      initials: `${fn[0]}${ln[0]}`.toUpperCase(),
      role: roles[Math.floor(rand() * roles.length)],
      department,
      type,
      status,
      salary: Math.round((62_000 + rand() * 148_000) / 500) * 500,
      startDate: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    });
  }

  return rows;
}

export const employeesDirectory = build();

export const departmentsList = departments;

export const formatMoney = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass, SearchX } from "lucide-react";
import { Button } from "@heroui/react";

const suggestions = [
  { to: "/", label: "Dashboard", hint: "KPI overview and the employee table" },
  { to: "/orders", label: "Orders", hint: "Search, refund, and export orders" },
  { to: "/mail/inbox", label: "Mail", hint: "Inbox, compose, and folders" },
  { to: "/analytics", label: "Analytics", hint: "Charts across four time ranges" },
];

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-6 sm:py-14">
      <div className="flex flex-col gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-surface-tertiary text-muted">
          <SearchX className="size-5" strokeWidth={1.8} />
        </span>
        <p className="text-xs font-medium uppercase tracking-wider text-muted">Error 404</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          That page doesn’t exist
        </h2>
        <p className="max-w-lg text-sm text-muted">
          There’s nothing at <code className="rounded bg-surface-tertiary px-1.5 py-0.5 text-xs">{pathname}</code>.
          It may have been renamed, or the link that brought you here is out of date.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onPress={() => navigate(-1)}>
          <ArrowLeft className="size-4" />
          Go back
        </Button>
        <Button variant="secondary" onPress={() => navigate("/")}>
          <Compass className="size-4" />
          Open the dashboard
        </Button>
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface">
        <p className="border-b border-border/60 px-4 py-3 text-xs font-medium uppercase tracking-wider text-muted">
          Popular pages
        </p>
        <ul className="divide-y divide-border/60">
          {suggestions.map((s) => (
            <li key={s.to}>
              <Link
                to={s.to}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-surface-secondary/60"
              >
                <span className="flex flex-col">
                  <span className="font-medium">{s.label}</span>
                  <span className="text-xs text-muted">{s.hint}</span>
                </span>
                <span aria-hidden className="text-muted">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

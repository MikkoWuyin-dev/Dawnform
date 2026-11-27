import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, Layers, Palette, Shield, Sparkles, Zap } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import { toCrmPerson } from "../data/crm";
import { SAAS_PLANS } from "../data/billing";
import { pushToast } from "../lib/toast-store";
import { PersonAvatar } from "../components/person-avatar";

const LOGOS = ["Northwind", "Fabrikam", "Contoso", "Tailspin", "Litware", "Wingtip"];

const TESTIMONIALS = [
  {
    quote:
      "We shipped an internal CRM and billing portal in a single afternoon. Switching between Default, Glass, and Brutalism skins took zero refactoring.",
    author: "Freja Lind",
    role: "VP, Platform Operations · Northwind Labs",
  },
  {
    quote:
      "The token-driven Recharts integration and unified Sheet primitive gave our analytics team a consistent UX across desktop and mobile.",
    author: "Soren Blake",
    role: "VP, Infrastructure · Contoso Data",
  },
  {
    quote:
      "Having Mail, Chat, CRM, and Finances in one original OSS codebase saved us months of boilerplate.",
    author: "Gwen Hartley",
    role: "SVP, Data Platform · Tailspin Cloud",
  },
];

const FAQS = [
  {
    q: "Are all 4 skins included out of the box?",
    a: "Yes. Default, Glass, Mauve, and Brutalism (each in light and dark mode) are implemented via [data-skin] CSS token blocks in src/index.css.",
  },
  {
    q: "Does Dawnform require a paid HeroUI Pro licence?",
    a: "No Pro package is installed. The component code targets open-source HeroUI v3 (@heroui/react), React 19, Tailwind CSS v4, and Recharts.",
  },
  {
    q: "How is data persisted in the demo?",
    a: "Interactive modules (Mail, Chat, CRM, Notifications) use useSyncExternalStore backed by versioned localStorage keys with instant demo-data reset.",
  },
  {
    q: "Can I deploy this to any static host?",
    a: "Yes. The repo includes SPA rewrites (vercel.json) so client-side routes survive a direct load or refresh on hosts that support fallbacks.",
  },
];

export default function MarketingPage() {
  const navigate = useNavigate();
  const [annual, setAnnual] = useState(true);

  return (
    <div className="flex flex-col gap-12 pb-8">
      {/* Hero */}
      <section className="flex flex-col items-center rounded-3xl border border-border bg-surface px-6 py-12 text-center sm:px-12">
        <Chip size="sm" variant="soft">
          <Sparkles className="mr-1 inline h-3 w-3" />
          Dawnform · Built on HeroUI v3 OSS · 4 Skins
        </Chip>
        <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Build modern SaaS workspaces without the boilerplate
        </h2>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Dawnform is a complete open-source UI kit featuring Dashboard, Mail, Chat, CRM, Finances, Billing, and Auth—powered by
          semantic design tokens.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button size="sm" variant="primary" onPress={() => navigate("/auth")}>
            Get started
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onPress={() =>
              pushToast({
                title: "Live demo active",
                description: "Use the header SkinPicker or ⌘K to switch themes.",
              })
            }
          >
            Explore skins
          </Button>
        </div>

        {/* Logo Cloud */}
        <div className="mt-10 w-full border-t border-border pt-6">
          <p className="mb-4 text-xs font-medium uppercase tracking-wider text-muted">
            Sample brands used across the demo
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold text-muted">
            {LOGOS.map((logo) => (
              <span key={logo}>{logo}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Grid */}
      <section className="flex flex-col gap-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Everything you need to ship</h3>
          <p className="text-xs text-muted">Composable blocks built on a single token architecture.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5 md:col-span-2">
            <Palette className="h-5 w-5 text-accent-text" />
            <h4 className="mt-3 text-base font-semibold text-foreground">4 Skins × Light &amp; Dark</h4>
            <p className="mt-1 text-xs text-muted">
              Switch between Default, Glass, Mauve, and Brutalism at runtime. Every surface, border, and chart series
              reads from CSS variables.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <Zap className="h-5 w-5 text-accent-text" />
            <h4 className="mt-3 text-base font-semibold text-foreground">Command Palette (⌘K)</h4>
            <p className="mt-1 text-xs text-muted">
              Jump to any route, trigger actions, or switch skins from anywhere in the app.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <Layers className="h-5 w-5 text-accent-text" />
            <h4 className="mt-3 text-base font-semibold text-foreground">Unified Sheet Primitive</h4>
            <p className="mt-1 text-xs text-muted">
              One off-canvas drawer with snap points and drag-to-dismiss across all templates.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 md:col-span-2">
            <Shield className="h-5 w-5 text-accent-text" />
            <h4 className="mt-3 text-base font-semibold text-foreground">Original OSS</h4>
            <p className="mt-1 text-xs text-muted">
              Apache-2.0 components, MIT tooling, and no proprietary runtime. Built on @heroui/react, React 19, Tailwind v4, and Recharts.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Simple, transparent pricing</h3>
            <p className="text-xs text-muted">Start free, upgrade as your team grows.</p>
          </div>
          <div className="inline-flex rounded-xl border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-lg px-3 py-1 text-xs font-medium ${
                !annual ? "bg-foreground text-background" : "text-muted"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`rounded-lg px-3 py-1 text-xs font-medium ${
                annual ? "bg-foreground text-background" : "text-muted"
              }`}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {SAAS_PLANS.map((plan) => {
            const price = annual ? plan.annualPrice : plan.monthlyPrice;
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 ${
                  plan.highlighted ? "border-accent bg-surface" : "border-border bg-surface"
                }`}
              >
                <div>
                  <h4 className="text-base font-semibold text-foreground">{plan.name}</h4>
                  <p className="mt-1 text-xs text-muted">{plan.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold text-foreground">${price}</span>
                    <span className="text-xs text-muted">/ mo</span>
                  </div>
                  <ul className="mt-4 flex flex-col gap-2 text-xs text-foreground">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent-text" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  size="sm"
                  variant={plan.highlighted ? "primary" : "secondary"}
                  onPress={() => navigate("/billing")}
                >
                  Choose {plan.name}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-lg font-semibold text-foreground">Loved by builders</h3><p className="text-xs text-muted">Illustrative quotes from fictional teams.</p></div>
        <div className="grid gap-4 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.author} className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
              <p className="text-xs leading-relaxed text-foreground">&ldquo;{t.quote}&rdquo;</p>
              <div className="flex items-center gap-2.5">
                <PersonAvatar person={toCrmPerson(t.author)} size="sm" />
                <div>
                  <div className="text-xs font-semibold text-foreground">{t.author}</div>
                  <div className="text-xs text-muted">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold text-foreground">Frequently asked questions</h3>
        <div className="flex flex-col gap-2">
          {FAQS.map((item) => (
            <details key={item.q} className="group rounded-2xl border border-border bg-surface p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground">
                <span>{item.q}</span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted">
        <span>Dawnform · Independent open-source demo · not affiliated with HeroUI or NextUI Inc.</span>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => navigate("/crm")} className="hover:text-foreground">
            CRM
          </button>
          <button type="button" onClick={() => navigate("/finances")} className="hover:text-foreground">
            Finances
          </button>
          <button type="button" onClick={() => navigate("/billing")} className="hover:text-foreground">
            Billing
          </button>
          <button type="button" onClick={() => navigate("/auth")} className="hover:text-foreground">
            Auth
          </button>
        </div>
      </footer>
    </div>
  );
}

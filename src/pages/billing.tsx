import { useState } from "react";
import { Check, Download, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import { Segmented } from "../components/segmented";
import {
  ADDON_PRODUCTS,
  INVOICES,
  SAAS_PLANS,
  type AddonProduct,
  type Invoice,
  type PlanId,
} from "../data/billing";
import { downloadCsv } from "../lib/csv";
import { pushToast } from "../lib/toast-store";
import { Sheet } from "../components/sheet";

type CartLine = { product: AddonProduct; qty: number };

/**
 * Annual savings are derived from the fixture prices, never asserted in copy:
 * Starter 0%, Pro 17.2%, Enterprise 20.2%. The toggle advertises the maximum
 * ("Save up to 20%") and each card carries its own exact figure.
 */
const savingFor = (plan: { monthlyPrice: number; annualPrice: number }) =>
  plan.monthlyPrice === 0
    ? 0
    : Math.round((1 - plan.annualPrice / plan.monthlyPrice) * 1000) / 10;
const maxSaving = Math.max(...SAAS_PLANS.map(savingFor));

export default function BillingPage() {
  const [annual, setAnnual] = useState(true);
  const [currentPlan, setCurrentPlan] = useState<PlanId>("pro");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const cartTotal = cart.reduce((s, l) => s + l.product.price * l.qty, 0);

  const addToCart = (product: AddonProduct) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) => (l.product.id === product.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { product, qty: 1 }];
    });
    pushToast({
      title: "Added to cart",
      description: `${product.name} ($${product.price}${product.unit})`,
      variant: "success",
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.product.id === productId ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0),
    );
  };

  const handleCheckout = () => {
    pushToast({
      title: "Checkout complete",
      description: `Subscribed to ${cartCount} add-on(s) for $${cartTotal}/mo (demo).`,
      variant: "success",
    });
    setCart([]);
    setCartOpen(false);
  };

  const handleExportInvoices = () => {
    downloadCsv(
      "billing-invoices.csv",
      ["Invoice", "Date", "Plan", "Amount (USD)", "Status"],
      INVOICES.map((inv) => [inv.id, inv.date, inv.plan, inv.amount, inv.status]),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Subscription &amp; Plans</h2>
          <p className="text-xs text-muted">Switch plans or toggle monthly/annual billing.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            ariaLabel="Billing cycle"
            options={[
              { id: "monthly", label: "Monthly" },
              {
                id: "annual",
                label: `Annual (save up to ${Math.floor(maxSaving)}%)`,
                title: `Pro saves ${savingFor({ monthlyPrice: 29, annualPrice: 24 })}%, Enterprise ${savingFor({ monthlyPrice: 99, annualPrice: 79 })}%`,
              },
            ]}
            value={annual ? "annual" : "monthly"}
            onChange={(id) => setAnnual(id === "annual")}
          />

          <Button size="sm" variant="secondary" onPress={() => setCartOpen(true)}>
            <ShoppingCart className="h-3.5 w-3.5" />
            Cart ({cartCount})
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {SAAS_PLANS.map((plan) => {
          const price = annual ? plan.annualPrice : plan.monthlyPrice;
          const saving = savingFor(plan);
          const isCurrent = currentPlan === plan.id;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 ${
                plan.highlighted ? "border-accent bg-surface" : "border-border bg-surface"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
                  {isCurrent ? (
                    <Chip size="sm" variant="soft" color="success">
                      Current plan
                    </Chip>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted">{plan.description}</p>
                <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-3xl font-semibold text-foreground">${price}</span>
                  <span className="text-xs text-muted">
                    {annual && saving > 0 ? "/ seat / mo, billed annually" : "/ seat / mo"}
                  </span>
                  {annual && saving > 0 ? (
                    <Chip size="sm" variant="soft" color="success">
                      −{saving}% vs monthly
                    </Chip>
                  ) : null}
                  {annual && saving === 0 ? (
                    <span className="text-xs text-muted">same on annual</span>
                  ) : null}
                </div>
                <ul className="mt-4 flex flex-col gap-2 text-xs text-foreground">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-accent-text" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                size="sm"
                variant={isCurrent ? "secondary" : "primary"}
                isDisabled={isCurrent}
                onPress={() => {
                  setCurrentPlan(plan.id);
                  pushToast({
                    title: `Switched to ${plan.name}`,
                    description: `Billing cycle: ${annual ? "Annual" : "Monthly"} (demo).`,
                    variant: "success",
                  });
                }}
              >
                {isCurrent ? "Active plan" : `Switch to ${plan.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold text-foreground">Workspace Add-ons</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ADDON_PRODUCTS.map((product) => (
            <div
              key={product.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{product.name}</span>
                  {product.badge ? (
                    <Chip size="sm" variant="soft">
                      {product.badge}
                    </Chip>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted">{product.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <span className="text-sm font-semibold text-foreground">
                  ${product.price}
                  <span className="text-xs font-normal text-muted">{product.unit}</span>
                </span>
                <Button size="sm" variant="secondary" onPress={() => addToCart(product)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Invoices</h2>
          <Button size="sm" variant="secondary" onPress={handleExportInvoices}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted">
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {INVOICES.map((inv) => (
                <tr key={inv.id} className="hover:bg-surface-secondary/40">
                  <td className="px-4 py-3 font-medium text-foreground">{inv.id}</td>
                  <td className="px-4 py-3 text-xs text-muted">{inv.date}</td>
                  <td className="px-4 py-3 text-xs text-foreground">{inv.plan}</td>
                  <td className="px-4 py-3">
                    <Chip size="sm" variant="soft" color="success">
                      {inv.status}
                    </Chip>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-semibold text-foreground">
                    ${inv.amount}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="secondary" onPress={() => setPreviewInvoice(inv)}>
                      Preview
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cart Sheet */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen} title={`Cart (${cartCount})`}>
        <div className="flex flex-col gap-4">
          {cart.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted">
              Your cart is empty. Add workspace add-ons to get started.
            </p>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                {cart.map((line) => (
                  <div
                    key={line.product.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">{line.product.name}</div>
                      <div className="text-xs text-muted">
                        ${line.product.price}
                        {line.product.unit}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease ${line.product.name}`}
                        onClick={() => updateQty(line.product.id, -1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted hover:text-foreground"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-medium text-foreground">{line.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${line.product.name}`}
                        onClick={() => updateQty(line.product.id, 1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted hover:text-foreground"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${line.product.name}`}
                        onClick={() => updateQty(line.product.id, -line.qty)}
                        className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-sm font-semibold text-foreground">
                <span>Monthly total</span>
                <span>${cartTotal}/mo</span>
              </div>

              <Button size="sm" variant="primary" onPress={handleCheckout}>
                Complete checkout
              </Button>
            </>
          )}
        </div>
      </Sheet>

      {/* Invoice Preview Sheet */}
      <Sheet
        open={Boolean(previewInvoice)}
        onOpenChange={(open) => {
          if (!open) setPreviewInvoice(null);
        }}
        title={previewInvoice?.id ?? "Invoice"}
      >
        {previewInvoice ? (
          <div className="flex flex-col gap-4 text-sm">
            <div className="rounded-xl border border-border bg-surface-secondary/50 p-4">
              <div className="text-xs text-muted">Amount paid</div>
              <div className="mt-1 text-2xl font-semibold text-foreground">${previewInvoice.amount}.00</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-muted">Date</div>
                <div className="mt-0.5 font-medium text-foreground">{previewInvoice.date}</div>
              </div>
              <div>
                <div className="text-muted">Status</div>
                <div className="mt-0.5 font-medium text-foreground">{previewInvoice.status}</div>
              </div>
              <div className="col-span-2">
                <div className="text-muted">Description</div>
                <div className="mt-0.5 font-medium text-foreground">{previewInvoice.plan}</div>
              </div>
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

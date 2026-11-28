import { useMemo, useState } from "react";
import { CalendarRange, Copy, Download, MoreHorizontal, ReceiptText, Search } from "lucide-react";
import {
  Button,
  Chip,
  Dropdown,
  Label,
  ListBox,
  Select,
  Table,
} from "@heroui/react";
import { HorizontalScrollHint } from "../components/horizontal-scroll-hint";
import { PersonAvatar } from "../components/person-avatar";
import { Sheet } from "../components/sheet";
import { downloadCsv } from "../lib/csv";
import { SectionCard } from "../components/widgets";
import { orderStatuses, orders as seedOrders, type OrderStatus } from "../data/mock";
import { pushToast } from "../lib/toast-store";

type Order = (typeof seedOrders)[number];

/** Ranges are anchored to the demo "today" (26 Nov 2026), matching the dashboard period. */
const DEMO_TODAY = new Date("2026-11-26T12:00:00Z");
const RANGE_DAYS: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90, all: 3650 };

const parseOrderDate = (value: string) => new Date(`${value} 12:00:00 UTC`);

const statusColor: Record<OrderStatus, "success" | "warning" | "default" | "danger"> = {
  Paid: "success",
  Pending: "warning",
  Refunded: "default",
  Failed: "danger",
};

export default function OrdersPage() {
  const [status, setStatus] = useState<string>("all");
  const [range, setRange] = useState("30d");
  const [query, setQuery] = useState("");
  const [orderList, setOrderList] = useState<Order[]>(seedOrders);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("damaged");

  const selected = orderList.find((o) => o.id === selectedId) ?? null;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = new Date(DEMO_TODAY);
    cutoff.setUTCDate(cutoff.getUTCDate() - (RANGE_DAYS[range] ?? 30));
    return orderList.filter((o) => {
      const byStatus = status === "all" || o.status === status;
      const byRange = parseOrderDate(o.date) >= cutoff;
      const byQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.person.name.toLowerCase().includes(q) ||
        o.person.email.toLowerCase().includes(q);
      return byStatus && byRange && byQuery;
    });
  }, [orderList, status, range, query]);

  const orderCounts = {
    failed: orderList.filter((o) => o.status === "Failed").length,
    pending: orderList.filter((o) => o.status === "Pending").length,
  };

  const refund = () => {
    if (!selected) return;
    const target = selected;
    setOrderList((list) =>
      list.map((o) => (o.id === target.id ? { ...o, status: "Refunded" as OrderStatus } : o)),
    );
    setRefundOpen(false);
    setSelectedId(null);
    pushToast({
      title: `Refunded ${target.total}`,
      description: `${target.id} · ${target.person.name} — back on the original card in 5–10 business days.`,
      variant: "success",
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Orders in view", value: String(rows.length) },
          {
            label: "Collected in view",
            value: `$${rows
              .filter((o) => o.status === "Paid")
              .reduce((sum, o) => sum + Number(o.total.replace(/[^\d.]/g, "")), 0)
              .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          },
          {
            label: "Needs attention",
            value: `${orderCounts.failed} failed · ${orderCounts.pending} pending`,
          },
        ].map((s) => (
          <div key={s.label} className="card-surface rounded-2xl border border-border/70 bg-surface p-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{s.value}</p>
          </div>
        ))}
      </div>

      <SectionCard
        title="Orders"
        description={`${orderList.length} orders in the demo set · refunds and status changes stay in this browser`}
        actions={
          <Button
            size="sm"
            variant="secondary"
            onPress={() =>
              downloadCsv(
                "orders.csv",
                ["Order ID", "Customer", "Email", "Status", "Total", "Date"],
                rows.map((o) => [o.id, o.person.name, o.person.email, o.status, o.total, o.date]),
              )
            }
          >
            <Download className="size-3.5" /> Export
          </Button>
        }
        bodyClassName="p-0 sm:p-0"
      >
        <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-5">
          <div className="flex min-w-52 flex-1 items-center gap-2 rounded-xl border border-border/70 bg-field px-3 py-2">
            <Search className="size-4 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search orders"
              aria-label="Search orders"
              className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
            />
          </div>

          <Select
            className="w-40"
            placeholder="Status"
            value={status}
            onChange={(k) => setStatus(String(k))}
            aria-label="Filter by status"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item key="all" id="all">
                  <Label>All statuses</Label>
                </ListBox.Item>
                {orderStatuses.map((s) => (
                  <ListBox.Item key={s} id={s}>
                    <Label>{s}</Label>
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          <Label className="text-xs font-medium text-foreground">Date range</Label>
          <Select
            className="w-44"
            value={range}
            onChange={(k) => setRange(String(k))}
          >
            <Select.Trigger>
              <CalendarRange className="size-4 text-muted" />
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item key="7d" id="7d">
                  <Label>Last 7 days</Label>
                </ListBox.Item>
                <ListBox.Item key="30d" id="30d">
                  <Label>Last 30 days</Label>
                </ListBox.Item>
                <ListBox.Item key="90d" id="90d">
                  <Label>Last 90 days</Label>
                </ListBox.Item>
                <ListBox.Item key="all" id="all">
                  <Label>All time</Label>
                </ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>
        </div>

        <HorizontalScrollHint id="orders-table-scroll-hint" />
        <Table>
          <Table.ScrollContainer
            aria-describedby="orders-table-scroll-hint"
            tabIndex={0}
            className="focus-visible:outline-2 focus-visible:outline-accent-text"
          >
            <Table.Content aria-label="Orders" className="min-w-[720px]">
              <Table.Header>
                <Table.Column isRowHeader>Order ID</Table.Column>
                <Table.Column>Customer</Table.Column>
                <Table.Column>Status</Table.Column>
                <Table.Column>Total</Table.Column>
                <Table.Column>Date</Table.Column>
                <Table.Column>Actions</Table.Column>
              </Table.Header>
              <Table.Body>
                {rows.map((o) => (
                  <Table.Row key={o.id} id={o.id}>
                    <Table.Cell>
                      <span className="text-sm font-medium tabular-nums">{o.id}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex items-center gap-2.5">
                        <PersonAvatar person={o.person} />
                        <div className="leading-tight">
                          <p className="text-sm font-medium">{o.person.name}</p>
                          <p className="text-xs text-muted">{o.person.email}</p>
                        </div>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Chip color={statusColor[o.status]} variant="soft" size="sm">
                        <Chip.Label>{o.status}</Chip.Label>
                      </Chip>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm tabular-nums">{o.total}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm text-muted">{o.date}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`View order ${o.id}`}
                          onPress={() => {
                            setSelectedId(o.id);
                            setRefundOpen(false);
                          }}
                        >
                          View
                        </Button>
                        <Dropdown>
                          <Dropdown.Trigger
                            aria-label={`Actions for order ${o.id}`}
                            className="button button--icon-only button--ghost inline-flex size-8 items-center justify-center rounded-xl text-muted hover:bg-surface-secondary hover:text-foreground"
                          >
                            <MoreHorizontal className="size-4" />
                          </Dropdown.Trigger>
                          <Dropdown.Popover placement="bottom end">
                            <Dropdown.Menu
                              aria-label={`Actions for order ${o.id}`}
                              onAction={(key) => {
                                const action = String(key);
                                if (action === "view") {
                                  setSelectedId(o.id);
                                  setRefundOpen(false);
                                }
                                if (action === "receipt") {
                                  pushToast({
                                    title: "Receipt resent",
                                    description: `${o.id} went to ${o.person.email}.`,
                                    variant: "success",
                                  });
                                }
                                if (action === "copy") {
                                  void navigator.clipboard?.writeText(o.id);
                                  pushToast({ title: "Order ID copied", description: o.id, variant: "success" });
                                }
                                if (action === "refund") {
                                  if (o.status === "Refunded") {
                                    pushToast({
                                      title: "Already refunded",
                                      description: `${o.id} was refunded earlier.`,
                                      variant: "warning",
                                    });
                                    return;
                                  }
                                  setSelectedId(o.id);
                                  setRefundOpen(true);
                                }
                              }}
                            >
                              <Dropdown.Item id="view">View details</Dropdown.Item>
                              <Dropdown.Item id="receipt" textValue="Resend receipt">
                                <span className="flex items-center gap-2">
                                  <ReceiptText className="size-3.5" /> Resend receipt
                                </span>
                              </Dropdown.Item>
                              <Dropdown.Item id="copy" textValue="Copy order ID">
                                <span className="flex items-center gap-2">
                                  <Copy className="size-3.5" /> Copy order ID
                                </span>
                              </Dropdown.Item>
                              <Dropdown.Item id="refund">Refund…</Dropdown.Item>
                            </Dropdown.Menu>
                          </Dropdown.Popover>
                        </Dropdown>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
                {rows.length === 0 && (
                  <Table.Row id="empty">
                    <Table.Cell colSpan={6}>
                      <div className="flex flex-col items-start gap-2 py-4">
                        <p className="text-sm text-muted">No orders match those filters.</p>
                        <Button
                          size="sm"
                          variant="secondary"
                          onPress={() => {
                            setStatus("all");
                            setRange("all");
                            setQuery("");
                          }}
                        >
                          Clear filters
                        </Button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </SectionCard>

      <Sheet
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) {
            setSelectedId(null);
            setRefundOpen(false);
          }
        }}
        title={selected ? `Order ${selected.id}` : "Order"}
        description="Side panel on desktop, draggable bottom sheet on phones."
        footer={
          <div className="flex items-center justify-between gap-2">
            <Button
              size="sm"
              variant="danger-soft"
              isDisabled={selected?.status === "Refunded"}
              onPress={() => setRefundOpen(true)}
            >
              {selected?.status === "Refunded" ? "Refunded" : "Refund order"}
            </Button>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onPress={() => setSelectedId(null)}>
                Close
              </Button>
              <Button
                size="sm"
                onPress={() => {
                  if (!selected) return;
                  pushToast({
                    title: "Receipt sent",
                    description: `A fresh receipt for ${selected.id} is on its way to ${selected.person.email}.`,
                    variant: "success",
                  });
                }}
              >
                Resend receipt
              </Button>
            </div>
          </div>
        }
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <PersonAvatar person={selected.person} />
                <div className="leading-tight">
                  <p className="text-sm font-medium">{selected.person.name}</p>
                  <p className="text-xs text-muted">{selected.person.email}</p>
                </div>
              </div>
              <Chip color={statusColor[selected.status]} variant="soft" size="sm">
                <Chip.Label>{selected.status}</Chip.Label>
              </Chip>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border/70 bg-surface-secondary/50 p-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Total</dt>
                <dd className="font-medium tabular-nums">{selected.total}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Placed</dt>
                <dd className="font-medium">{selected.date}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Payment</dt>
                <dd className="font-medium">Visa ···· 4242</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Fulfilment</dt>
                <dd className="font-medium">Standard · 3–5 days</dd>
              </div>
            </dl>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Items</p>
              <ul className="flex flex-col divide-y divide-border/60 rounded-xl border border-border/70">
                {[
                  { name: "Dawnform Workspace — Annual", qty: 1, price: "$1,188.00" },
                  { name: "Extra seats (×5)", qty: 5, price: "$96.50" },
                ].map((item) => (
                  <li key={item.name} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                    <span className="min-w-0 truncate">{item.name}</span>
                    <span className="shrink-0 text-muted">×{item.qty}</span>
                    <span className="shrink-0 tabular-nums">{item.price}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Timeline</p>
              <ol className="flex flex-col gap-3 border-l border-border/70 pl-3 text-sm">
                {[
                  ["Order placed", selected.date],
                  ["Payment captured", selected.date],
                  ["Receipt emailed", "Delivered"],
                ].map(([label, meta]) => (
                  <li key={label} className="relative">
                    <span className="absolute -left-[17px] top-1.5 size-2 rounded-full bg-accent" />
                    <p className="font-medium">{label}</p>
                    <p className="text-xs text-muted">{meta}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        <Sheet
          open={refundOpen}
          onOpenChange={setRefundOpen}
          nested
          title="Issue refund"
          description="Review the amount before you confirm."
          snapPoints={[0.52, 0.85]}
          footer={
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" onPress={() => setRefundOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="danger" onPress={refund}>
                Refund {selected?.total}
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted">
              The full amount goes back to the original payment method within 5–10 business days.
              This cannot be undone.
            </p>
            <Select
              className="w-full"
              placeholder="Reason"
              value={refundReason}
              onChange={(k) => setRefundReason(String(k))}
              aria-label="Refund reason"
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="damaged">
                    <Label>Damaged on arrival</Label>
                  </ListBox.Item>
                  <ListBox.Item id="duplicate">
                    <Label>Duplicate charge</Label>
                  </ListBox.Item>
                  <ListBox.Item id="requested">
                    <Label>Customer requested</Label>
                  </ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>
            <div className="rounded-xl border border-danger-soft bg-danger-soft/40 p-3 text-xs">
              <p className="font-medium text-foreground">
                Refunding {selected?.total} to {selected?.person.name}
              </p>
              <p className="mt-1 text-muted">
                The order status changes to Refunded and the payment cannot be re-captured.
                Escape closes this panel without refunding.
              </p>
            </div>
          </div>
        </Sheet>
      </Sheet>
    </div>
  );
}

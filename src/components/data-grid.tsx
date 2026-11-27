import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  type ColumnDef,
  type ColumnPinningState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
  Columns3,
  Download,
  MoreHorizontal,
  Pin,
  PinOff,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  Button,
  Checkbox,
  Chip,
  Dropdown,
  Label,
  ListBox,
  Select,
} from "@heroui/react";
import {
  departmentsList,
  employeesDirectory,
  formatDate,
  formatMoney,
  type Employee,
} from "../data/employees";
import { downloadCsv } from "../lib/csv";
import { pushToast } from "../lib/toast-store";
import { PersonAvatar } from "./person-avatar";
import { Sheet } from "./sheet";

const ROW_HEIGHT = 56;

/** Clipboard writes can be refused (insecure context, permissions) — say so. */
async function copyEmail(email: string) {
  try {
    await navigator.clipboard.writeText(email);
    pushToast({ title: "Email copied", description: email, variant: "success" });
  } catch {
    pushToast({
      title: "Could not copy",
      description: "The browser blocked clipboard access.",
      variant: "danger",
    });
  }
}

const statusColor: Record<Employee["status"], "success" | "warning" | "default"> = {
  Active: "success",
  "On leave": "warning",
  Invited: "default",
};

/** Narrow screens can’t afford a pinned 120px ID column — drop it and the low-value ones. */
const NARROW = typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

export function DataGrid() {
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [removeOpen, setRemoveOpen] = useState(false);
  /** Cell edits made through the bulk bar / row menu, keyed by row id. */
  const [overrides, setOverrides] = useState<Record<string, Partial<Employee>>>({});
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    NARROW ? { id: false, type: false, startDate: false } : {},
  );
  const [columnPinning, setColumnPinning] = useState<ColumnPinningState>({
    left: NARROW ? ["select"] : ["select", "id"],
    right: ["actions"],
  });

  const data = useMemo(() => {
    return employeesDirectory
      .filter((e) => !removedIds.includes(e.id))
      .map((e) => (overrides[e.id] ? { ...e, ...overrides[e.id] } : e))
      .filter((e) => {
        const byDept = department === "all" || e.department === department;
        const byStatus = status === "all" || e.status === status;
        return byDept && byStatus;
      });
  }, [department, status, overrides, removedIds]);

  const setStatusFor = (ids: string[], next: Employee["status"]) =>
    setOverrides((prev) => {
      const out = { ...prev };
      for (const id of ids) out[id] = { ...out[id], status: next };
      return out;
    });

  const setDepartmentFor = (ids: string[], next: Employee["department"]) =>
    setOverrides((prev) => {
      const out = { ...prev };
      for (const id of ids) out[id] = { ...out[id], department: next };
      return out;
    });

  const removeRows = (ids: string[]) => {
    setRemovedIds((prev) => [...prev, ...ids]);
    pushToast({
      title: ids.length === 1 ? "1 employee removed" : `${ids.length} employees removed`,
      description: "Local demo data only — nothing external changed.",
      variant: "success",
      action: {
        label: "Undo",
        onPress: () => setRemovedIds((prev) => prev.filter((id) => !ids.includes(id))),
      },
      durationMs: 6000,
    });
  };

  const columns = useMemo<ColumnDef<Employee>[]>(
    () => [
      {
        id: "select",
        size: 44,
        enableSorting: false,
        enableHiding: false,
        header: ({ table }) => (
          <Checkbox
            slot="selection"
            aria-label="Select all rows"
            isSelected={table.getIsAllRowsSelected()}
            isIndeterminate={table.getIsSomeRowsSelected()}
            onChange={(isSelected: boolean) => table.toggleAllRowsSelected(isSelected)}
          >
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
            </Checkbox.Content>
          </Checkbox>
        ),
        cell: ({ row }) => (
          <Checkbox
            slot="selection"
            aria-label={`Select ${row.original.name}`}
            isSelected={row.getIsSelected()}
            isDisabled={!row.getCanSelect()}
            onChange={(isSelected: boolean) => row.toggleSelected(isSelected)}
          >
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
            </Checkbox.Content>
          </Checkbox>
        ),
      },
      {
        id: "id",
        accessorKey: "id",
        header: "Worker ID",
        size: 120,
        cell: ({ getValue }) => (
          <span className="text-xs tabular-nums text-muted">#{getValue<string>()}</span>
        ),
      },
      {
        id: "name",
        accessorKey: "name",
        header: "Member",
        size: 260,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <PersonAvatar person={{ initials: row.original.initials }} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium">{row.original.name}</p>
              <p className="truncate text-xs text-muted">{row.original.email}</p>
            </div>
          </div>
        ),
      },
      {
        id: "role",
        accessorKey: "role",
        header: "Role",
        size: 200,
        cell: ({ getValue }) => <span className="text-sm">{getValue<string>()}</span>,
      },
      {
        id: "department",
        accessorKey: "department",
        header: "Department",
        size: 150,
        cell: ({ getValue }) => (
          <span className="rounded-md bg-surface-tertiary px-2 py-0.5 text-xs text-muted">
            {getValue<string>()}
          </span>
        ),
      },
      {
        id: "type",
        accessorKey: "type",
        header: "Type",
        size: 120,
        cell: ({ getValue }) => (
          <span className="text-sm text-muted">{getValue<string>()}</span>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        size: 130,
        cell: ({ getValue }) => {
          const value = getValue<Employee["status"]>();
          return (
            <Chip color={statusColor[value]} variant="soft" size="sm">
              <Chip.Label>{value}</Chip.Label>
            </Chip>
          );
        },
      },
      {
        id: "salary",
        accessorKey: "salary",
        header: "Salary",
        size: 130,
        cell: ({ getValue }) => (
          <span className="text-sm tabular-nums">{formatMoney(getValue<number>())}</span>
        ),
      },
      {
        id: "startDate",
        accessorKey: "startDate",
        header: "Started",
        size: 140,
        cell: ({ getValue }) => (
          <span className="text-sm tabular-nums text-muted">{formatDate(getValue<string>())}</span>
        ),
      },
      {
        id: "actions",
        size: 64,
        enableSorting: false,
        enableHiding: false,
        // Icon-only column, but an empty columnheader is an axe violation
        // (empty-table-header) and gives screen readers nothing to announce.
        header: () => <span className="sr-only">Row actions</span>,
        cell: ({ row }) => {
          const person = row.original;
          return (
            <Dropdown>
              <Dropdown.Trigger
                aria-label={`Actions for ${person.name}`}
                className="button button--icon-only button--ghost inline-flex size-8 items-center justify-center rounded-xl text-muted hover:bg-surface-secondary hover:text-foreground"
              >
                <MoreHorizontal className="size-4" />
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu
                  aria-label={`Actions for ${person.name}`}
                  onAction={(key) => {
                    const action = String(key);
                    if (action === "copy") void copyEmail(person.email);
                    if (action === "active") setStatusFor([person.id], "Active");
                    if (action === "leave") setStatusFor([person.id], "On leave");
                    if (action === "invited") setStatusFor([person.id], "Invited");
                    if (action === "remove") removeRows([person.id]);
                  }}
                >
                  <Dropdown.Item id="copy">Copy email</Dropdown.Item>
                  <Dropdown.Item id="active">Set status · Active</Dropdown.Item>
                  <Dropdown.Item id="leave">Set status · On leave</Dropdown.Item>
                  <Dropdown.Item id="invited">Set status · Invited</Dropdown.Item>
                  <Dropdown.Item id="remove">Remove from directory</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          );
        },
      },
    ],
    [],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, rowSelection, columnVisibility, columnPinning },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getRowId: (row) => row.id,
    enableRowSelection: true,
    globalFilterFn: "includesString",
  });

  const rows = table.getRowModel().rows;
  const selected = table.getSelectedRowModel().rows;

  const scrollRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(44);

  // The sticky header lives inside the scroll container, so the virtualizer must
  // know to skip it — otherwise row offsets drift and rows slide under the header.
  useLayoutEffect(() => {
    const measure = () => setHeaderHeight(headerRef.current?.offsetHeight ?? 44);
    measure();
    const observer = new ResizeObserver(measure);
    if (headerRef.current) observer.observe(headerRef.current);
    return () => observer.disconnect();
  }, []);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    scrollMargin: headerHeight,
  });

  const visibleColumns = table.getVisibleLeafColumns();
  const leftPinned = table.getLeftVisibleLeafColumns();
  const rightPinned = table.getRightVisibleLeafColumns();

  /** Sticky offsets derived from the visible column sizes. */
  const leftOffsets = useMemo(() => {
    const map = new Map<string, number>();
    let acc = 0;
    for (const col of leftPinned) {
      map.set(col.id, acc);
      acc += col.getSize();
    }
    return map;
  }, [leftPinned]);

  const rightOffsets = useMemo(() => {
    const map = new Map<string, number>();
    let acc = 0;
    for (const col of [...rightPinned].reverse()) {
      map.set(col.id, acc);
      acc += col.getSize();
    }
    return map;
  }, [rightPinned]);

  const exportCsv = () => {
    const source = selected.length ? selected.map((r) => r.original) : rows.map((r) => r.original);
    downloadCsv(
      "employees.csv",
      ["Worker ID", "Name", "Email", "Role", "Department", "Type", "Status", "Salary", "Started"],
      source.map((e) => [e.id, e.name, e.email, e.role, e.department, e.type, e.status, e.salary, e.startDate]),
    );
  };

  const totalWidth = visibleColumns.reduce((sum, col) => sum + col.getSize(), 0);

  return (
    <>
    <section className="card-surface flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-surface">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-3 py-2.5">
        {selected.length > 0 ? (
          <>
            <span className="rounded-md bg-accent-soft px-2 py-1 text-xs font-medium text-accent-soft-foreground">
              {selected.length} selected
            </span>
            <Button size="sm" variant="secondary" onPress={exportCsv}>
              <Download className="size-3.5" /> Export
            </Button>
            <Dropdown>
              <Dropdown.Trigger
                aria-label="Assign selected people to a department"
                className="button button--sm button--secondary inline-flex shrink-0 items-center gap-1.5"
              >
                <UserPlus className="size-3.5" /> Assign
                <ChevronDown className="size-3" />
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu
                  aria-label="Department"
                  onAction={(key) => {
                    const next = String(key) as Employee["department"];
                    const ids = selected.map((row) => row.id);
                    setDepartmentFor(ids, next);
                    setRowSelection({});
                    pushToast({
                      title: `${ids.length} assigned to ${next}`,
                      description:
                        department !== "all" && department !== next
                          ? "They left the current department filter, so the row count dropped."
                          : "Local demo data only.",
                      variant: "success",
                      action: {
                        label: "Undo",
                        onPress: () =>
                          setOverrides((prev) => {
                            const out = { ...prev };
                            for (const id of ids) {
                              const { department: _drop, ...rest } = out[id] ?? {};
                              out[id] = rest;
                            }
                            return out;
                          }),
                      },
                      durationMs: 6000,
                    });
                  }}
                >
                  {departmentsList.map((dept) => (
                    <Dropdown.Item key={dept} id={dept} textValue={dept}>
                      <Label>{dept}</Label>
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
            <Button size="sm" variant="danger-soft" onPress={() => setRemoveOpen(true)}>
              <Trash2 className="size-3.5" /> Remove
            </Button>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Clear selection"
              className="ml-auto"
              onPress={() => setRowSelection({})}
            >
              <X className="size-4" />
            </Button>
          </>
        ) : (
          <>
            <div className="flex min-w-48 flex-1 items-center gap-2 rounded-xl border border-border/70 bg-field px-3 py-1.5">
              <Search className="size-4 text-muted" />
              <input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Search name, role, email…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
              />
            </div>

            <Select
              className="w-40"
              placeholder="Department"
              value={department}
              onChange={(k) => setDepartment(String(k))}
              aria-label="Filter by department"
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="all">
                    <Label>All departments</Label>
                  </ListBox.Item>
                  {departmentsList.map((d) => (
                    <ListBox.Item key={d} id={d}>
                      <Label>{d}</Label>
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              className="w-32"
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
                  <ListBox.Item id="all">
                    <Label>All</Label>
                  </ListBox.Item>
                  {["Active", "On leave", "Invited"].map((s) => (
                    <ListBox.Item key={s} id={s}>
                      <Label>{s}</Label>
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <Dropdown>
              <Dropdown.Trigger
                className="button button--sm button--secondary inline-flex shrink-0 items-center gap-1.5"
                aria-label="Column settings"
              >
                <Columns3 className="size-3.5" /> Columns
                <ChevronDown className="size-3 text-muted" />
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu aria-label="Columns">
                  {table
                    .getAllLeafColumns()
                    .filter((col) => col.getCanHide())
                    .map((col) => (
                      <Dropdown.Item
                        key={col.id}
                        id={col.id}
                        textValue={String(col.columnDef.header ?? col.id)}
                        onAction={() => col.toggleVisibility()}
                      >
                        <span className="flex w-full items-center gap-2">
                          <span className="flex size-4 items-center justify-center">
                            {col.getIsVisible() && <Check className="size-3.5 text-accent-text" />}
                          </span>
                          {String(col.columnDef.header ?? col.id)}
                        </span>
                      </Dropdown.Item>
                    ))}
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>

            <Dropdown>
              <Dropdown.Trigger
                className="button button--sm button--secondary inline-flex shrink-0 items-center gap-1.5"
                aria-label="Pinning"
              >
                <Pin className="size-3.5" /> Pin
                <ChevronDown className="size-3 text-muted" />
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu aria-label="Pin columns">
                  <Dropdown.Item id="pin-member" textValue="Pin member column">
                    <span
                      className="flex w-full items-center gap-2"
                      onClick={() => {
                        const pinned = columnPinning.left ?? [];
                        setColumnPinning({
                          ...columnPinning,
                          left: pinned.includes("name")
                            ? pinned.filter((c) => c !== "name")
                            : [...pinned, "name"],
                        });
                      }}
                    >
                      {columnPinning.left?.includes("name") ? (
                        <PinOff className="size-3.5" />
                      ) : (
                        <Pin className="size-3.5" />
                      )}
                      {columnPinning.left?.includes("name") ? "Unpin" : "Pin"} Member column
                    </span>
                  </Dropdown.Item>
                  <Dropdown.Item id="reset-pins" textValue="Reset pinning">
                    <span
                      className="flex w-full items-center gap-2"
                      onClick={() => setColumnPinning({ left: NARROW ? ["select"] : ["select", "id"], right: ["actions"] })}
                    >
                      <PinOff className="size-3.5" /> Reset pinning
                    </span>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>

            <Button size="sm" variant="secondary" onPress={exportCsv}>
              <Download className="size-3.5" /> Export
            </Button>
          </>
        )}
      </div>

      {/* grid */}
      <div
        ref={scrollRef}
        role="table"
        aria-label="Employee directory"
        aria-rowcount={data.length}
        aria-colcount={table.getVisibleLeafColumns().length}
        className="max-h-[560px] overflow-auto"
      >
        <div style={{ minWidth: totalWidth }} className="relative" role="presentation">
          {/* header */}
          <div
            ref={headerRef}
            role="row"
            className="sticky top-0 z-20 flex border-b border-border/70 bg-surface-secondary/80 backdrop-blur-sm"
          >
            {table.getHeaderGroups()[0].headers.map((header) => {
              const col = header.column;
              const isLeft = columnPinning.left?.includes(col.id);
              const isRight = columnPinning.right?.includes(col.id);
              const sorted = col.getIsSorted();
              return (
                <div
                  key={header.id}
                  role="columnheader"
                  aria-sort={
                    !col.getCanSort()
                      ? undefined
                      : sorted === "asc"
                        ? "ascending"
                        : sorted === "desc"
                          ? "descending"
                          : "none"
                  }
                  aria-colindex={header.index + 1}
                  style={{
                    width: col.getSize(),
                    ...(isLeft
                      ? { position: "sticky", left: leftOffsets.get(col.id) ?? 0, zIndex: 25 }
                      : {}),
                    ...(isRight
                      ? { position: "sticky", right: rightOffsets.get(col.id) ?? 0, zIndex: 25 }
                      : {}),
                  }}
                  className={[
                    "flex shrink-0 items-center gap-1 px-3 py-2.5 text-xs font-medium uppercase tracking-wide text-muted",
                    isLeft || isRight ? "bg-surface-secondary" : "",
                    isLeft ? "border-r border-border/70 shadow-[6px_0_10px_-8px_rgba(0,0,0,0.35)]" : "",
                    isRight ? "border-l border-border/70 shadow-[-6px_0_10px_-8px_rgba(0,0,0,0.35)]" : "",
                  ].join(" ")}
                >
                  {header.isPlaceholder ? null : col.getCanSort() ? (
                    <button
                      type="button"
                      aria-label={`Sort by ${String(col.columnDef.header ?? col.id)}`}
                      onClick={col.getToggleSortingHandler()}
                      className="inline-flex items-center gap-1 outline-none transition-colors hover:text-foreground focus-visible:text-foreground"
                    >
                      {flexRender(col.columnDef.header, header.getContext())}
                      {sorted === "asc" ? (
                        <ChevronUp className="size-3 text-accent-text" />
                      ) : sorted === "desc" ? (
                        <ChevronDown className="size-3 text-accent-text" />
                      ) : (
                        <ArrowUpDown className="size-3 opacity-40" />
                      )}
                    </button>
                  ) : (
                    flexRender(col.columnDef.header, header.getContext())
                  )}
                </div>
              );
            })}
          </div>

          {/* virtualized body */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center gap-1 px-4 py-16 text-center">
              <p className="text-sm font-medium">No employees match those filters</p>
              <p className="text-xs text-muted">Try clearing the search or switching department.</p>
            </div>
          ) : (
            <div
              role="rowgroup"
              style={{
                height: rowVirtualizer.getTotalSize(),
                position: "relative",
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = rows[virtualRow.index];
                return (
                  <div
                    key={row.id}
                    role="row"
                    aria-rowindex={virtualRow.index + 2}
                    aria-selected={row.getIsSelected() || undefined}
                    className={[
                      "absolute left-0 flex w-full border-b border-border/50 text-sm transition-colors",
                      row.getIsSelected() ? "bg-accent-soft/40" : "hover:bg-surface-secondary/50",
                    ].join(" ")}
                    style={{
                      top: 0,
                      height: ROW_HEIGHT,
                      transform: `translateY(${virtualRow.start - headerHeight}px)`,
                    }}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const col = cell.column;
                      const isLeft = columnPinning.left?.includes(col.id);
                      const isRight = columnPinning.right?.includes(col.id);
                      return (
                        <div
                          key={cell.id}
                          role="cell"
                          aria-colindex={cell.column.getIndex() + 1}
                          style={{
                            width: col.getSize(),
                            ...(isLeft
                              ? {
                                  position: "sticky",
                                  left: leftOffsets.get(col.id) ?? 0,
                                  zIndex: 10,
                                }
                              : {}),
                            ...(isRight
                              ? {
                                  position: "sticky",
                                  right: rightOffsets.get(col.id) ?? 0,
                                  zIndex: 10,
                                }
                              : {}),
                          }}
                          className={[
                            "flex shrink-0 items-center px-3",
                            isLeft || isRight
                              ? row.getIsSelected()
                                ? "bg-accent-soft/40"
                                : "bg-surface"
                              : "",
                            isLeft ? "border-r border-border/60" : "",
                            isRight ? "border-l border-border/60" : "",
                          ].join(" ")}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-3 py-2 text-xs text-muted">
        <span className="tabular-nums">
          {rows.length} of {employeesDirectory.length} rows
          {globalFilter && ` · filtered by “${globalFilter}”`}
          {selected.length > 0 && ` · ${selected.length} selected`}
        </span>
        <span className="tabular-nums">Virtualized · {ROW_HEIGHT}px rows</span>
      </div>
    </section>

    <Sheet
      open={removeOpen}
      onOpenChange={(open) => {
        if (!open) setRemoveOpen(false);
      }}
      title="Remove selected employees"
      description={`Remove ${selected.length} employee${selected.length === 1 ? "" : "s"}? This cannot be undone.`}
    >
      <div className="flex flex-col gap-4">
        <Button size="sm" variant="ghost" onPress={() => setRemoveOpen(false)}>
          Cancel
        </Button>
        <Button
          size="sm"
          variant="danger"
          onPress={() => {
            const ids = selected.map((row) => row.id);
            setRowSelection({});
            setRemoveOpen(false);
            removeRows(ids);
          }}
        >
          Remove
        </Button>
      </div>
    </Sheet>
    </>
  );
}

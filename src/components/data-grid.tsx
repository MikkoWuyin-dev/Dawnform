import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  flexRender,
  type RowData,
  type Table as TableInstance,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react";
import { HorizontalScrollHint } from "./horizontal-scroll-hint";

const DEFAULT_ROW_HEIGHT = 56;
const DEFAULT_OVERSCAN = 8;
const DEFAULT_MAX_BODY_HEIGHT = 560;

/**
 * A virtualized, horizontally scrollable renderer for a TanStack Table instance.
 * Consumers own table state, columns, cell renderers, and enabled table features.
 */
export interface DataGridProps<TData extends RowData> {
  /** TanStack table configured by the consuming application. */
  table: TableInstance<TData>;
  /** Accessible name for the grid. */
  ariaLabel: string;
  /** Optional content shown when the table's current row model is empty. */
  emptyState?: ReactNode;
  /** Maximum scroll-region height in pixels or any valid CSS length. */
  maxBodyHeight?: number | string;
  /** Fixed row estimate and rendered row height, in pixels. Defaults to 56. */
  rowHeight?: number;
  /** Virtualizer buffer. Defaults to 8 rows. */
  overscan?: number;
  /** Optional class for the scroll region. */
  className?: string;
}

/**
 * Render a TanStack Table instance with Dawnform table styling and row virtualization.
 * Sorting, filtering, selection, pinning, visibility, and cell actions are configured on `table`.
 */
export function DataGrid<TData extends RowData>({
  table,
  ariaLabel,
  emptyState = <p className="px-4 py-12 text-center text-sm text-muted">No rows to display.</p>,
  maxBodyHeight = DEFAULT_MAX_BODY_HEIGHT,
  rowHeight = DEFAULT_ROW_HEIGHT,
  overscan = DEFAULT_OVERSCAN,
  className = "",
}: DataGridProps<TData>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(44);
  const hintId = useId();

  useLayoutEffect(() => {
    const measure = () => setHeaderHeight(headerRef.current?.offsetHeight ?? 44);
    measure();
    const observer = new ResizeObserver(measure);
    if (headerRef.current) observer.observe(headerRef.current);
    return () => observer.disconnect();
  }, []);

  const rows = table.getRowModel().rows;
  const headerGroups = table.getHeaderGroups();
  const visibleColumns = table.getVisibleLeafColumns();
  const leftPinned = table.getLeftVisibleLeafColumns();
  const rightPinned = table.getRightVisibleLeafColumns();

  // TanStack Virtual manages live scroll measurements; React Compiler intentionally skips memoizing it.
  // oxlint-disable-next-line react/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan,
    scrollMargin: headerHeight,
  });

  const leftOffsets = useMemo(() => {
    const offsets = new Map<string, number>();
    let offset = 0;
    for (const column of leftPinned) {
      offsets.set(column.id, offset);
      offset += column.getSize();
    }
    return offsets;
  }, [leftPinned]);

  const rightOffsets = useMemo(() => {
    const offsets = new Map<string, number>();
    let offset = 0;
    for (const column of [...rightPinned].reverse()) {
      offsets.set(column.id, offset);
      offset += column.getSize();
    }
    return offsets;
  }, [rightPinned]);

  const totalWidth = visibleColumns.reduce((sum, column) => sum + column.getSize(), 0);

  return (
    <>
      <HorizontalScrollHint id={hintId} />
      <div
        ref={scrollRef}
        role="table"
        aria-label={ariaLabel}
        aria-describedby={hintId}
        aria-rowcount={rows.length + headerGroups.length}
        aria-colcount={visibleColumns.length}
        tabIndex={0}
        className={`overflow-auto focus-visible:outline-2 focus-visible:outline-accent-text ${className}`.trim()}
        style={{ maxHeight: maxBodyHeight }}
      >
        <div style={{ minWidth: totalWidth }}>
          <div
            ref={headerRef}
            role="rowgroup"
            className="sticky top-0 z-20 bg-surface-secondary/80 backdrop-blur-sm"
          >
            {headerGroups.map((group) => (
              <div key={group.id} role="row" className="flex border-b border-border/70">
                {group.headers.map((header) => {
                  const column = header.column;
                  const isLeft = leftOffsets.has(column.id);
                  const isRight = rightOffsets.has(column.id);
                  const sorted = column.getIsSorted();
                  const headerText = typeof column.columnDef.header === "string"
                    ? column.columnDef.header
                    : column.id;

                  return (
                    <div
                      key={header.id}
                      role="columnheader"
                      aria-sort={
                        !column.getCanSort()
                          ? undefined
                          : sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : "none"
                      }
                      aria-colindex={column.getIndex() + 1}
                      aria-colspan={header.colSpan > 1 ? header.colSpan : undefined}
                      style={{
                        width: header.getSize(),
                        ...(isLeft
                          ? { position: "sticky" as const, left: leftOffsets.get(column.id) ?? 0, zIndex: 25 }
                          : {}),
                        ...(isRight
                          ? { position: "sticky" as const, right: rightOffsets.get(column.id) ?? 0, zIndex: 25 }
                          : {}),
                      }}
                      className={[
                        "flex shrink-0 items-center gap-1 px-3 py-2.5 text-xs font-medium uppercase tracking-wide text-muted",
                        isLeft || isRight ? "bg-surface-secondary" : "",
                        isLeft ? "border-r border-border/70 shadow-[6px_0_10px_-8px_rgba(0,0,0,0.35)]" : "",
                        isRight ? "border-l border-border/70 shadow-[-6px_0_10px_-8px_rgba(0,0,0,0.35)]" : "",
                      ].join(" ")}
                    >
                      {header.isPlaceholder ? null : column.getCanSort() ? (
                        <button
                          type="button"
                          aria-label={`Sort by ${headerText}`}
                          onClick={column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 outline-none transition-colors hover:text-foreground focus-visible:text-foreground"
                        >
                          {flexRender(column.columnDef.header, header.getContext())}
                          {sorted === "asc" ? (
                            <ChevronUp aria-hidden="true" className="size-3 text-accent-text" />
                          ) : sorted === "desc" ? (
                            <ChevronDown aria-hidden="true" className="size-3 text-accent-text" />
                          ) : (
                            <ArrowUpDown aria-hidden="true" className="size-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(column.columnDef.header, header.getContext())
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {rows.length === 0 ? (
            emptyState
          ) : (
            <div role="rowgroup" style={{ height: rowVirtualizer.getTotalSize(), position: "relative" }}>
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = rows[virtualRow.index];
                return (
                  <div
                    key={row.id}
                    role="row"
                    aria-rowindex={virtualRow.index + headerGroups.length + 1}
                    aria-selected={row.getIsSelected() || undefined}
                    className={[
                      "absolute left-0 flex w-full border-b border-border/50 text-sm transition-colors",
                      row.getIsSelected() ? "bg-accent-soft/40" : "hover:bg-surface-secondary/50",
                    ].join(" ")}
                    style={{
                      top: 0,
                      height: rowHeight,
                      transform: `translateY(${virtualRow.start - headerHeight}px)`,
                    }}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const column = cell.column;
                      const isLeft = leftOffsets.has(column.id);
                      const isRight = rightOffsets.has(column.id);
                      return (
                        <div
                          key={cell.id}
                          role="cell"
                          aria-colindex={column.getIndex() + 1}
                          style={{
                            width: column.getSize(),
                            ...(isLeft
                              ? { position: "sticky" as const, left: leftOffsets.get(column.id) ?? 0, zIndex: 10 }
                              : {}),
                            ...(isRight
                              ? { position: "sticky" as const, right: rightOffsets.get(column.id) ?? 0, zIndex: 10 }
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
    </>
  );
}

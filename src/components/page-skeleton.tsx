/**
 * Route-level skeleton screens for the demo.
 *
 * Lazy routes suspend while their chunk downloads, and this is what fills the
 * gap. Shapes follow the destination page's layout — a board of cards for
 * `/tracker`, a table for the records pages, panes for mail and chat — so the
 * content lands in place instead of jumping from one generic block.
 *
 * Demo-only: the shipped primitives are `Skeleton` and `SkeletonText`.
 */
import type { ReactElement } from "react";
import { Skeleton, SkeletonText } from "./skeleton";

type Shape = "dashboard" | "board" | "table" | "inbox" | "thread" | "generic";

function shapeFor(pathname: string): Shape {
  if (pathname === "/" || pathname === "/analytics") return "dashboard";
  if (pathname === "/tracker") return "board";
  if (pathname.startsWith("/mail")) return "inbox";
  if (pathname.startsWith("/chat")) return "thread";
  if (/^\/(orders|employees|finances|billing|crm|marketing|settings|help|new)/.test(pathname.replace(/\/$/, ""))) {
    return "table";
  }
  return "generic";
}

function PageHeader() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-3 w-64" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-24 rounded-xl" />
        <Skeleton className="h-8 w-28 rounded-xl" />
      </div>
    </div>
  );
}

function DashboardShape() {
  return (
    <>
      <PageHeader />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <Skeleton className="mb-4 h-3 w-32" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
          <Skeleton className="h-3 w-28" />
          <SkeletonText lines={5} />
        </div>
      </div>
    </>
  );
}

function BoardShape() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-8 w-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-8 w-28 rounded-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((column) => (
          <div key={column} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            {[0, 1, 2].slice(0, column === 2 ? 1 : 2).map((card) => (
              <div key={card} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3.5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-4 w-40" />
                <SkeletonText lines={2} />
                <div className="flex items-center justify-between">
                  <Skeleton className="size-6 rounded-full" />
                  <Skeleton className="h-1 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function TableShape() {
  return (
    <>
      <PageHeader />
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-56 rounded-xl" />
        <Skeleton className="h-8 w-24 rounded-xl" />
        <Skeleton className="h-8 w-24 rounded-xl" />
      </div>
      <div className="rounded-2xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-3 w-24" />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="flex items-center gap-4">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="ml-auto h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function InboxShape() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-3">
        <Skeleton className="mb-1 h-8 w-full rounded-xl" />
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="flex flex-col gap-2 rounded-xl p-2">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-10" />
            </div>
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
        <Skeleton className="h-6 w-64" />
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-3 w-32" />
        </div>
        <SkeletonText lines={8} />
      </div>
    </div>
  );
}

function ThreadShape() {
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,18rem)_1fr]">
      <div className="hidden flex-col gap-2 rounded-2xl border border-border bg-surface p-3 xl:flex">
        <Skeleton className="mb-1 h-8 w-full rounded-xl" />
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center gap-2 rounded-xl p-2">
            <Skeleton className="size-7 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4">
        {[0, 1].map((bubble) => (
          <div key={bubble} className="flex items-start gap-3">
            <Skeleton className="size-7 rounded-full" />
            <div className="flex-1 rounded-2xl border border-border bg-surface p-4">
              <SkeletonText lines={bubble === 0 ? 3 : 5} />
            </div>
          </div>
        ))}
        <Skeleton className="h-12 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function GenericShape() {
  return (
    <>
      <Skeleton className="h-9 w-56 rounded-xl" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <SkeletonText lines={4} />
      </div>
    </>
  );
}

const shapes: Record<Shape, () => ReactElement> = {
  dashboard: DashboardShape,
  board: BoardShape,
  table: TableShape,
  inbox: InboxShape,
  thread: ThreadShape,
  generic: GenericShape,
};

const labels: Record<Shape, string> = {
  dashboard: "Loading dashboard…",
  board: "Loading board…",
  table: "Loading records…",
  inbox: "Loading mail…",
  thread: "Loading conversation…",
  generic: "Loading page…",
};

export function PageSkeleton({ pathname }: { pathname: string }) {
  const shape = shapeFor(pathname);
  const Shape = shapes[shape];
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5">
      <span className="sr-only">{labels[shape]}</span>
      <Shape />
    </div>
  );
}

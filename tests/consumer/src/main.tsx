/* oxlint-disable react/only-export-components -- the fixture's component is mounted by this entrypoint. */
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CommandMenu,
  DataGrid,
  EmptyState,
  Field,
  Notice,
  SectionCard,
  Skeleton,
  SkeletonText,
  ThemeProvider,
  WorkspaceLayout,
  type DataGridProps,
} from "@mikkowuyin-dev/dawnform";
import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import "./main.css";

type WorkItem = {
  id: string;
  title: string;
  owner: string;
  status: "Open" | "Done";
};

const initialItems: WorkItem[] = [
  { id: "task-1", title: "Review navigation API", owner: "Mina", status: "Open" },
  { id: "task-2", title: "Document empty state", owner: "Leo", status: "Done" },
  { id: "task-3", title: "Check mobile layout", owner: "Sam", status: "Open" },
];

function ConsumerApp() {
  const [items, setItems] = useState(initialItems);
  const columns = useMemo<ColumnDef<WorkItem, unknown>[]>(
    () => [
      { accessorKey: "title", header: "Work item", size: 300 },
      { accessorKey: "owner", header: "Owner", size: 160 },
      { accessorKey: "status", header: "Status", size: 140 },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        size: 180,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => {
              setItems((current) => current.map((item) =>
                item.id === row.original.id
                  ? { ...item, status: item.status === "Open" ? "Done" : "Open" }
                  : item,
              ));
            }}
          >
            Toggle status
          </button>
        ),
      },
    ],
    [],
  );
  // oxlint-disable-next-line react/incompatible-library
  const table = useReactTable({
    data: items,
    columns,
    getRowId: (item) => item.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableRowSelection: true,
  });
  const gridProps: DataGridProps<WorkItem> = {
    table,
    ariaLabel: "Work items",
    maxBodyHeight: 360,
    rowHeight: 52,
    emptyState: (
      <EmptyState
        title="No work items"
        description="Add an item to get started."
      />
    ),
  };

  return (
    <ThemeProvider>
      <WorkspaceLayout header={<div style={{ padding: 16 }}>Consumer preview</div>}>
        <div style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
        <h1>Dawnform package consumer</h1>
        <Notice variant="info" title="Kit primitives are available from the package entry." />
        <Field label="Search work items" description="This field wrapper pairs labels with native or HeroUI controls.">
          {(props) => <input {...props} type="search" />}
        </Field>
        <CommandMenu open={false} onOpenChange={() => undefined} items={[{ id: "refresh", label: "Refresh", onSelect: () => undefined }]} />
        <p>Built from the packed package, with consumer-owned rows, columns, and cell actions.</p>
        <SectionCard title="Work queue" description={`${items.length} sample items`}>
          <DataGrid {...gridProps} />
        </SectionCard>
        <SectionCard title="Queue loading" description="Skeleton shapes ship from the package entry.">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Skeleton className="size-10 rounded-full" />
            <div style={{ flex: 1 }}>
              <SkeletonText lines={3} />
            </div>
          </div>
        </SectionCard>
        </div>
      </WorkspaceLayout>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")!).render(<ConsumerApp />);

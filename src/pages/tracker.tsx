import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Plus } from "lucide-react";
import { Button, Chip, Input } from "@heroui/react";
import { pushToast } from "../lib/toast-store";
import { PersonAvatar } from "../components/person-avatar";
import { columns, tasks as mockTasks, type Task } from "../data/mock";

type ColumnId = Task["column"];

const columnOrder: ColumnId[] = columns.map((column) => column.id);

const tagColor: Record<string, "accent" | "success" | "warning" | "default"> = {
  Engineering: "accent",
  Design: "warning",
  Frontend: "success",
  Product: "default",
};

function columnLabel(id: ColumnId) {
  return columns.find((column) => column.id === id)?.label ?? id;
}

function TaskCard({
  task,
  dragging,
  onDragStart,
  onDragEnd,
  onMove,
}: {
  task: Task;
  dragging: boolean;
  onDragStart: (task: Task) => void;
  onDragEnd: () => void;
  onMove: (task: Task, to: ColumnId) => void;
}) {
  const [done, total] = task.subtasks;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const index = columnOrder.indexOf(task.column);
  const previous = index > 0 ? columnOrder[index - 1] : null;
  const next = index >= 0 && index < columnOrder.length - 1 ? columnOrder[index + 1] : null;

  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", task.id);
        onDragStart(task);
      }}
      onDragEnd={onDragEnd}
      className={`card-surface group flex cursor-grab flex-col gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-md active:cursor-grabbing ${
        dragging ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <Chip color={tagColor[task.tag] ?? "default"} variant="soft" size="sm">
          <Chip.Label>{task.tag}</Chip.Label>
        </Chip>
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <CalendarDays className="size-3.5" />
          {task.due}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium leading-snug">{task.title}</h3>
        <p className="text-xs leading-relaxed text-muted">{task.description}</p>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            {task.assignees.map((p) => (
              <PersonAvatar key={p.id} person={p} />
            ))}
          </div>
          <span className="text-xs tabular-nums text-muted">
            {done}/{total}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-1 w-16 overflow-hidden rounded-full bg-surface-tertiary">
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center">
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              isDisabled={!previous}
              aria-label={previous ? `Move ${task.title} to ${columnLabel(previous)}` : `Move ${task.title} left`}
              onPress={() => previous && onMove(task, previous)}
            >
              <ArrowLeft className="size-3.5" />
            </Button>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              isDisabled={!next}
              aria-label={next ? `Move ${task.title} to ${columnLabel(next)}` : `Move ${task.title} right`}
              onPress={() => next && onMove(task, next)}
            >
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

function NewTaskComposer({
  column,
  onClose,
  onCreate,
}: {
  column: ColumnId;
  onClose: () => void;
  onCreate: (task: Task) => void;
}) {
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("");

  const tags = Array.from(new Set(mockTasks.map((t) => t.tag)));

  const add = () => {
    if (!title.trim()) return;
    const now = new Date();
    const task: Task = {
      id: `task-${Date.now()}`,
      title: title.trim(),
      description: "",
      column,
      tag: tag || tags[0] || "Product",
      due: now.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      assignees: [],
      subtasks: [0, 0],
    };
    onCreate(task);
  };

  return (
    <div className="card-surface rounded-xl border border-border bg-surface p-4 shadow-lg animate-in">
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">New task</h3>
          <span className="text-xs text-muted">Adding to {columnLabel(column)}</span>
        </div>
        <Input
          placeholder="Task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          className="w-full"
          autoFocus
        />
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-muted">Tag</span>
          {tags.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tag === t ? "primary" : "secondary"}
              onPress={() => setTag(t)}
            >
              {t}
            </Button>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button size="sm" variant="ghost" onPress={onClose}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onPress={add} isDisabled={!title.trim()}>
            Add task
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function TrackerPage() {
  const [tasks, setTasks] = useState(mockTasks);
  const [filter, setFilter] = useState<string | null>(null);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskColumn, setNewTaskColumn] = useState<ColumnId | undefined>();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<ColumnId | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const tags = Array.from(new Set(tasks.map((t) => t.tag)));
  const composerColumn = newTaskColumn ?? "todo";

  const closeComposer = () => {
    setNewTaskOpen(false);
    // Forgetting the remembered column keeps the next "New task" from landing
    // in whichever column the user last cancelled.
    setNewTaskColumn(undefined);
  };

  const openComposer = (column?: ColumnId) => {
    setNewTaskColumn(column);
    setNewTaskOpen(true);
  };

  useEffect(() => {
    if (!newTaskOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeComposer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [newTaskOpen]);

  const moveTask = (task: Task, to: ColumnId) => {
    if (task.column === to) return;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, column: to } : t)));
    setAnnouncement(`Moved ${task.title} to ${columnLabel(to)}.`);
    pushToast({ title: "Task moved", description: `${task.title} → ${columnLabel(to)}`, variant: "success" });
  };

  const addTask = (task: Task) => {
    setTasks((prev) => [...prev, task]);
    setAnnouncement(`Added ${task.title} to ${columnLabel(task.column)}.`);
    pushToast({ title: "Task created", description: task.title, variant: "success" });
    closeComposer();
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={filter === null ? "primary" : "secondary"}
            onPress={() => setFilter(null)}
          >
            All
          </Button>
          {tags.map((tag) => (
            <Button
              key={tag}
              size="sm"
              variant={filter === tag ? "primary" : "secondary"}
              onPress={() => setFilter(tag)}
            >
              {tag}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="primary" onPress={() => openComposer()}>
          <Plus className="size-3.5" /> New task
        </Button>
      </div>

      {newTaskOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={closeComposer}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`New task in ${columnLabel(composerColumn)}`}
            className="bg-surface rounded-xl border border-border p-6 shadow-2xl w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <NewTaskComposer
              column={composerColumn}
              onClose={closeComposer}
              onCreate={addTask}
            />
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((col) => {
          const items = tasks.filter((t) => t.column === col.id && (!filter || t.tag === filter));
          const isDropTarget = dropTarget === col.id;
          return (
            <section
              key={col.id}
              aria-labelledby={`tracker-column-${col.id}`}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setDropTarget(col.id);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("text/plain");
                setDropTarget(null);
                setDraggingId(null);
                const task = tasks.find((t) => t.id === id);
                if (task) moveTask(task, col.id);
              }}
              className={`flex flex-col gap-2 rounded-xl transition-colors ${
                isDropTarget ? "bg-surface-secondary/60 ring-1 ring-accent/40" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 id={`tracker-column-${col.id}`} className="text-sm font-semibold">
                    {col.label}
                  </h2>
                  <span className="rounded-md bg-surface-tertiary px-1.5 text-xs tabular-nums text-muted">
                    {items.length}
                  </span>
                </div>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={`Add to ${col.label}`}
                  onPress={() => openComposer(col.id)}
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>

              <div className="flex flex-col gap-2.5">
                {items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    dragging={draggingId === task.id}
                    onDragStart={(dragged) => setDraggingId(dragged.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDropTarget(null);
                    }}
                    onMove={moveTask}
                  />
                ))}
                {items.length === 0 && (
                  <p className="rounded-xl border border-dashed border-border/70 p-6 text-center text-xs text-muted">
                    Nothing here yet.
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

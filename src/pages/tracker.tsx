import { useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { Button, Chip, Input } from "@heroui/react";
import { pushToast } from "../lib/toast-store";
import { PersonAvatar } from "../components/person-avatar";
import { columns, tasks as mockTasks, type Task } from "../data/mock";

const tagColor: Record<string, "accent" | "success" | "warning" | "default"> = {
  Engineering: "accent",
  Design: "warning",
  Frontend: "success",
  Product: "default",
};

function TaskCard({ task }: { task: Task }) {
  const [done, total] = task.subtasks;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <article className="card-surface group flex flex-col gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-md">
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
        <div className="h-1 w-16 overflow-hidden rounded-full bg-surface-tertiary">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </article>
  );
}

function NewTaskComposer({
  onClose,
  defaultColumn,
  onCreate,
}: {
  onClose: () => void;
  defaultColumn?: string;
  onCreate: (task: Task) => void;
}) {
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState(defaultColumn ?? "");
  const [submitting, setSubmitting] = useState(false);

  const tags = Array.from(new Set(mockTasks.map((t) => t.tag)));

  const add = () => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    const now = new Date();
    const task: Task = {
      id: `task-${Date.now()}`,
      title: title.trim(),
      description: "",
      column: "todo",
      tag: (tag ?? tags[0]) ?? "Product",
      due: now.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      assignees: [],
      subtasks: [0, 0],
    };
    onCreate(task);
    pushToast({ title: "Task created", description: task.title, variant: "success" });
    onClose();
    setSubmitting(false);
  };

  return (
    <div className="card-surface rounded-xl border border-border bg-surface p-4 shadow-lg animate-in">
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">New task</h3>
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
          <Button size="sm" variant="primary" onPress={add} isDisabled={submitting || !title.trim()}>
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
  const [newTaskColumn, setNewTaskColumn] = useState<string | undefined>();
  const tags = Array.from(new Set(tasks.map((t) => t.tag)));

  const addTask = (task: Task) => {
    const target = newTaskColumn;
    setTasks((prev) => [...prev, { ...task, column: (target ?? "todo") as Task["column"] }]);
    setNewTaskOpen(false);
    setNewTaskColumn(undefined);
  };

  return (
    <div className="flex flex-col gap-5">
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
        <Button size="sm" variant="primary" onPress={() => setNewTaskOpen(true)}>
          <Plus className="size-3.5" /> New task
        </Button>
      </div>

      {newTaskOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setNewTaskOpen(false)}
        >
          <div
            className="bg-surface rounded-xl border border-border p-6 shadow-2xl w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <NewTaskComposer
              onClose={() => setNewTaskOpen(false)}
              defaultColumn={newTaskColumn}
              onCreate={addTask}
            />
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((col) => {
          const items = tasks.filter((t) => t.column === col.id && (!filter || t.tag === filter));
          return (
            <section key={col.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold">{col.label}</h2>
                  <span className="rounded-md bg-surface-tertiary px-1.5 text-xs tabular-nums text-muted">
                    {items.length}
                  </span>
                </div>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={`Add to ${col.label}`}
                  onPress={() => {
                    setNewTaskColumn(col.id);
                    setNewTaskOpen(true);
                  }}
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>

              <div className="flex flex-col gap-2.5">
                {items.map((task) => (
                  <TaskCard key={task.id} task={task} />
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

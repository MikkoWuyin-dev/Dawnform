import { useState } from "react";
import { Boxes, FileUp, Inbox, Moon, Sparkles, Sun } from "lucide-react";
import { Button, Checkbox, Chip, Dropdown } from "@heroui/react";
import { skins } from "../lib/skins";
import { useTheme } from "../lib/theme";
import { pushToast } from "../lib/toast-store";
import { Sheet } from "../components/sheet";
import { Skeleton, SkeletonText } from "../components/skeleton";

export default function KitPage() {
  const { skin, setSkin, theme, toggle } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [checked, setChecked] = useState(true);
  const [files, setFiles] = useState<{ name: string; size: string }[]>([]);

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Live Skin & Theme Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex items-center gap-2">
          <Boxes className="h-4 w-4 text-accent-text" />
          <span className="text-sm font-semibold text-foreground">Live Skin Preview</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {skins.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSkin(s.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                skin === s.id
                  ? "bg-foreground text-background"
                  : "border border-border text-muted hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
          <Button size="sm" variant="secondary" onPress={toggle}>
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === "dark" ? "Light" : "Dark"}
          </Button>
        </div>
      </div>

      {/* Buttons & Chips */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Buttons</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary">Primary</Button>
            <Button size="sm" variant="secondary">Secondary</Button>
            <Button size="sm" variant="ghost">Ghost</Button>
            <Button size="sm" variant="danger-soft">Danger Soft</Button>
            <Button size="sm" variant="primary" isDisabled>Disabled</Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Chips &amp; Status</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Chip size="sm" variant="soft">Default</Chip>
            <Chip size="sm" variant="soft" color="success">Success</Chip>
            <Chip size="sm" variant="soft" color="warning">Warning</Chip>
            <Chip size="sm" variant="soft" color="danger">Danger</Chip>
            <Chip size="sm" variant="primary">Primary</Chip>
          </div>
        </div>
      </div>

      {/* Overlays & Toasts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Overlays (Sheet &amp; Dropdown)</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary" onPress={() => setSheetOpen(true)}>
              Open Sheet
            </Button>
            <Dropdown.Root>
              <Dropdown.Trigger className="inline-flex h-8 items-center rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-secondary">
                Open Dropdown
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom start">
                <Dropdown.Menu
                  aria-label="Kit dropdown"
                  onAction={(key) => pushToast({ title: `Selected: ${String(key)}` })}
                >
                  <Dropdown.Item key="duplicate" id="duplicate" textValue="Duplicate">Duplicate</Dropdown.Item>
                  <Dropdown.Item key="archive" id="archive" textValue="Archive">Archive</Dropdown.Item>
                  <Dropdown.Item key="delete" id="delete" textValue="Delete">Delete</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown.Root>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Global Toasts</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onPress={() => pushToast({ title: "Info toast", variant: "default" })}>
              Info
            </Button>
            <Button size="sm" variant="secondary" onPress={() => pushToast({ title: "Saved successfully", variant: "success" })}>
              Success
            </Button>
            <Button size="sm" variant="secondary" onPress={() => pushToast({ title: "Approaching limit", variant: "warning" })}>
              Warning
            </Button>
            <Button size="sm" variant="secondary" onPress={() => pushToast({ title: "Action failed", variant: "danger" })}>
              Danger
            </Button>
          </div>
        </div>
      </div>

      {/* Form Controls & Dropzone */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">Form Controls</h2>
          <input
            type="text"
            aria-label="Sample text input"
            placeholder="Text input..."
            className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted"
          />
          <Checkbox isSelected={checked} onChange={setChecked}>
            <span className="text-xs text-foreground">Enable workspace notifications</span>
          </Checkbox>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">File Dropzone (Metadata Only)</h2>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface-secondary/40 p-4 text-center hover:border-accent">
            <FileUp className="h-5 w-5 text-muted" />
            <span className="text-xs font-medium text-foreground">Click to attach files</span>
            <span className="text-xs text-muted">Only file names &amp; sizes are displayed</span>
            <input
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []).map((f) => ({
                  name: f.name,
                  size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                }));
                setFiles(picked);
              }}
            />
          </label>
          {files.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {files.map((f) => (
                <Chip key={f.name} size="sm" variant="soft">
                  {f.name} ({f.size})
                </Chip>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Empty State & Skeletons */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <Inbox className="h-6 w-6 text-muted" />
          <div className="text-sm font-medium text-foreground">No items yet</div>
          <p className="text-xs text-muted">Create your first record to see it appear here.</p>
          <Button size="sm" variant="primary" onPress={() => pushToast({ title: "Action triggered", variant: "success" })}>
            <Sparkles className="h-3.5 w-3.5" />
            Create item
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-foreground">Skeletons</h2>
          <p className="text-xs text-muted">
            Shapes match the content that lands. Announced by the region that owns the data, not by the shape.
          </p>
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-1/3" />
              <SkeletonText lines={2} />
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-5/6 rounded-xl" />
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="Kit Sheet Preview">
        <p className="text-xs text-muted">
          This is the unified Sheet primitive used across Dashboard, Mail, Chat, CRM, Finances, Billing, and Notifications.
        </p>
      </Sheet>
    </div>
  );
}

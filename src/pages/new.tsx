import { useState } from "react";
import { Check } from "lucide-react";
import {
  Button,
  Chip,
  Description,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
} from "@heroui/react";
import { SectionCard } from "../components/widgets";
import { pushToast } from "../lib/toast-store";

const KINDS = [
  { id: "order", label: "Order" },
  { id: "task", label: "Task" },
  { id: "report", label: "Report" },
] as const;

type Kind = (typeof KINDS)[number]["id"];

export default function NewPage() {
  const [kind, setKind] = useState<Kind>("order");
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  /** Everything the user actually created, echoed back instead of a bare "success". */
  const [created, setCreated] = useState<{ title: string; assignee: string; amount: string } | null>(
    null,
  );

  const reset = () => {
    setTitle("");
    setAssignee("");
    setAmount("");
    setNotes("");
    setTitleError(null);
    setCreated(null);
  };

  const submit = () => {
    if (title.trim().length < 3) {
      setTitleError("Give it a title of at least 3 characters.");
      return;
    }
    setTitleError(null);
    const record = { title: title.trim(), assignee, amount: amount.trim() };
    setCreated(record);
    reset();
    setTitle(record.title);
    pushToast({
      title: `${kind[0].toUpperCase()}${kind.slice(1)} “${record.title}” created`,
      description: "Demo only — this kit has no backend, so nothing was sent anywhere.",
      variant: "success",
      action: { label: "Clear", onPress: reset },
    });
  };

  // A draft is only a draft until the required field has content.
  const dirty = title.trim() !== "" || assignee !== "" || amount.trim() !== "" || notes !== "";

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {KINDS.map((k) => (
            <Button
              key={k.id}
              size="sm"
              variant={kind === k.id ? "primary" : "secondary"}
              onPress={() => {
                setKind(k.id);
                setCreated(null);
              }}
            >
              {k.label}
            </Button>
          ))}
        </div>
        <Chip color={dirty ? "accent" : "default"} variant="soft" size="sm" className="ml-auto">
          <Chip.Label>{created ? "Created" : dirty ? "Draft · unsaved" : "Empty"}</Chip.Label>
        </Chip>
      </div>

      <SectionCard title={`New ${kind}`} description="Create it now, refine the details later.">
        <div className="flex flex-col gap-5">
          <TextField
            isRequired
            value={title}
            onChange={(value) => {
              setTitle(value);
              if (titleError) setTitleError(null);
            }}
          >
            <Label>Title</Label>
            <Input placeholder={`Name this ${kind}`} />
            <Description>Visible to everyone in your workspace.</Description>
            {titleError ? (
              <p role="alert" className="mt-1 text-xs text-danger">
                {titleError}
              </p>
            ) : null}
          </TextField>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="new-assignee-label">
                Assignee
              </span>
              <Select
                className="w-full"
                placeholder="Unassigned"
                aria-labelledby="new-assignee-label"
                value={assignee}
                onChange={(key) => setAssignee(String(key))}
              >
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {["Nadia Rahman", "Tomas Beck", "Priya Nair", "Elias Moreno"].map((p) => (
                      <ListBox.Item key={p} id={p}>
                        <Label>{p}</Label>
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>

            <TextField value={amount} onChange={setAmount}>
              <Label>Amount</Label>
              <Input placeholder="0.00" inputMode="decimal" />
              <Description>Leave blank for non-billable items.</Description>
            </TextField>
          </div>

          <TextField value={notes} onChange={setNotes}>
            <Label>Notes</Label>
            <Input placeholder="Anything the team should know" />
          </TextField>
        </div>
      </SectionCard>

      {created ? (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-border/70 bg-success-soft/40 p-4">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-success-soft-foreground">
            <Check className="size-4" /> {kind} created
          </p>
          <p className="text-xs text-muted">
            “{created.title}”
            {created.assignee ? ` · assigned to ${created.assignee}` : " · unassigned"}
            {created.amount ? ` · ${created.amount}` : ""} — kept in this page only, not sent.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="secondary" onPress={reset} isDisabled={!dirty && !created}>
          Cancel
        </Button>
        <Button variant="primary" onPress={submit}>
          Create {kind}
        </Button>
      </div>
    </div>
  );
}

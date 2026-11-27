import { useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import {
  Button,
  Description,
  Input,
  Label,
  ListBox,
  Select,
  Switch,
  TextField,
} from "@heroui/react";
import { SectionCard } from "../components/widgets";
import { currencies, provinces } from "../data/mock";
import { pushToast } from "../lib/toast-store";
import {
  isDirty,
  resetSettings,
  saveSettings,
  useSettings,
  validateSettings,
  type OrgSettings,
  type SettingsErrors,
} from "../lib/settings-store";

function fieldId(label: string) {
  return label.toLowerCase().replace(/\s+/g, "-");
}

function Field({
  label,
  description,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  inputMode,
}: {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  inputMode?: "text" | "decimal";
}) {
  const id = fieldId(label);
  const isInvalid = !!error;
  return (
    <TextField className="w-full">
      <Label>{label}</Label>
      <Input
        id={id}
        placeholder={placeholder}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={isInvalid}
        aria-describedby={isInvalid ? `${id}-error` : description ? id : undefined}
      />
      {description && <Description>{description}</Description>}
      {isInvalid && (
        <p id={`${id}-error`} role="alert" className="mt-1 flex items-start gap-1 text-xs text-danger">
          <AlertCircle className="mt-px size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </TextField>
  );
}

function PickerField({
  label,
  description,
  options,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  description?: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <span className="text-sm font-medium" id={`${fieldId(label)}-label`}>
        {label}
      </span>
      <Select
        className="w-full"
        placeholder={placeholder}
        value={value}
        onChange={(key) => onChange(String(key))}
        aria-labelledby={`${fieldId(label)}-label`}
      >
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {options.map((option) => (
              <ListBox.Item key={option} id={option}>
                <Label>{option}</Label>
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      {description && <p className="text-xs text-muted">{description}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const saved = useSettings();
  /** Bumping the key is how the form re-initialises after a demo reset. */
  const [formKey, setFormKey] = useState(0);

  return <SettingsForm key={formKey} saved={saved} onReset={() => setFormKey((n) => n + 1)} />;
}

function SettingsForm({ saved, onReset }: { saved: OrgSettings; onReset: () => void }) {
  const [draft, setDraft] = useState<OrgSettings>(saved);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const patch = (next: Partial<OrgSettings>) => {
    setDraft((prev) => {
      const merged = { ...prev, ...next };
      // Re-validate only fields the user already tripped, so typing does not
      // shout at them before they have finished.
      setErrors((current) => {
        const keys = Object.keys(current) as (keyof OrgSettings)[];
        if (keys.length === 0) return current;
        const fresh = validateSettings(merged);
        const out: SettingsErrors = {};
        for (const key of keys) if (fresh[key]) out[key] = fresh[key];
        return out;
      });
      return merged;
    });
  };

  const dirty = isDirty(draft, saved);
  const errorCount = Object.keys(errors).length;

  const save = () => {
    const result = saveSettings(draft);
    if (!result.ok) {
      setErrors(result.errors);
      pushToast({
        title: `Fix ${Object.keys(result.errors).length} field${Object.keys(result.errors).length === 1 ? "" : "s"} before saving`,
        description: "Nothing was written.",
        variant: "danger",
      });
      return;
    }
    setErrors({});
    setSavedAt(Date.now());
    pushToast({
      title: "Settings saved",
      description: "Written to this browser’s local storage — reload to confirm it sticks.",
      variant: "success",
    });
  };

  const reset = () => {
    resetSettings();
    onReset();
    pushToast({
      title: "Settings reset",
      description: "Stored profile cleared; the shipped defaults are back.",
      variant: "default",
    });
  };

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <SectionCard title="Organization profile" description="Details shown to your customers.">
        <div className="flex max-w-2xl flex-col gap-5">
          <Field
            label="Organization Name"
            description="This will be displayed on your public profile."
            value={draft.orgName}
            onChange={(value) => patch({ orgName: value })}
            error={errors.orgName}
          />
          <Field
            label="Organization Bio"
            description={`Shown on your public profile. ${draft.orgBio.length}/240 characters.`}
            value={draft.orgBio}
            onChange={(value) => patch({ orgBio: value })}
            error={errors.orgBio}
          />
          <Field
            label="Organization Email"
            description="This is how customers can contact you for support."
            value={draft.orgEmail}
            onChange={(value) => patch({ orgEmail: value })}
            error={errors.orgEmail}
            type="email"
          />
          <div className="flex items-start justify-between gap-4 rounded-xl border border-border/60 bg-surface-secondary/40 p-3">
            <div>
              <p className="text-sm font-medium">Show email on public profile</p>
              <p className="text-xs text-muted">
                Lets prospective customers reach support directly.
              </p>
            </div>
            <Switch
              isSelected={draft.showEmail}
              onChange={(next) => patch({ showEmail: next })}
              aria-label="Show email"
            >
              <Switch.Content>
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Content>
            </Switch>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Address" description="This is where your organization is registered.">
        <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field
              label="Street address"
              value={draft.street}
              onChange={(value) => patch({ street: value })}
            />
          </div>
          <Field label="City" value={draft.city} onChange={(value) => patch({ city: value })} />
          <PickerField
            label="Province / State"
            options={provinces}
            value={draft.province}
            onChange={(value) => patch({ province: value })}
            placeholder="Province / State"
          />
          <Field
            label="Postal / ZIP"
            value={draft.postal}
            onChange={(value) => patch({ postal: value })}
            error={errors.postal}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Currency"
        description="The currency that your organization will be collecting."
      >
        <div className="max-w-sm">
          <PickerField
            label="Currency"
            options={currencies}
            value={draft.currency}
            onChange={(value) => patch({ currency: value })}
            placeholder="Select currency"
          />
        </div>
      </SectionCard>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto inline-flex items-center gap-1.5 text-sm" aria-live="polite">
          {errorCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-danger">
              <AlertCircle className="size-4" />
              {errorCount} field{errorCount === 1 ? "" : "s"} need attention
            </span>
          ) : dirty ? (
            <span className="text-muted">Unsaved changes</span>
          ) : savedAt ? (
            <span className="inline-flex items-center gap-1.5 text-success-soft-foreground">
              <Check className="size-4" /> Changes saved
            </span>
          ) : null}
        </span>
        <Button variant="secondary" onPress={reset}>
          Reset
        </Button>
        <Button variant="primary" onPress={save} isDisabled={!dirty}>
          Save changes
        </Button>
      </div>
      <p className="text-xs text-muted">
        Saved to <code className="font-mono">dawnform-settings-v2</code> in this browser. There is no
        backend — “Reset” clears the key and restores the shipped defaults.
      </p>
    </div>
  );
}

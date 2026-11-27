import { Check, ChevronDown } from "lucide-react";
import { Dropdown } from "@heroui/react";
import { useTheme } from "../lib/theme";
import { skins, type SkinId } from "../lib/skins";

function Swatch({ colors }: { colors: [string, string, string] }) {
  return (
    <span
      aria-hidden
      className="grid size-4 shrink-0 grid-cols-2 overflow-hidden rounded-[5px] ring-1 ring-black/10"
    >
      <span style={{ background: colors[0] }} />
      <span style={{ background: colors[1] }} />
      <span style={{ background: colors[2] }} className="col-span-2" />
    </span>
  );
}

export function SkinPicker() {
  const { skin, setSkin } = useTheme();
  const current = skins.find((s) => s.id === skin) ?? skins[0];

  return (
    <Dropdown>
      <Dropdown.Trigger
        className="flex items-center gap-2 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-sm text-foreground outline-none transition-colors hover:bg-surface-secondary"
        aria-label={`Skin: ${current.label}`}
      >
        <Swatch colors={current.swatch} />
        <span className="hidden sm:inline">{current.label}</span>
        <ChevronDown className="size-3.5 text-muted" />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label="Choose a skin"
          onAction={(key) => setSkin(String(key) as SkinId)}
        >
          {skins.map((s) => (
            <Dropdown.Item key={s.id} id={s.id} textValue={s.label}>
              <div className="flex items-start gap-2.5 py-0.5">
                <span className="pt-0.5">
                  <Swatch colors={s.swatch} />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{s.label}</span>
                  <span className="text-xs text-muted">{s.blurb}</span>
                </span>
                {s.id === skin && <Check className="ml-auto size-4 text-accent-text" />}
              </div>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

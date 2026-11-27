import { useSyncExternalStore } from "react";

/**
 * Organization profile store (audit C10).
 *
 * Settings used to be the one page in the kit where "Save changes" was a lie:
 * it flashed a confirmation and wrote nothing, so a reload reverted every
 * field. It now follows the same shape as the mail / chat / CRM stores —
 * `useSyncExternalStore` over a versioned `localStorage` key — with the
 * addition of validation, because a save that accepts `bad-email` is worse
 * than one that does nothing.
 *
 * The form keeps its own draft; only Save writes. That keeps typing from
 * hammering localStorage and makes "unsaved changes" a real, derivable state.
 */

const STORAGE_KEY = "dawnform-settings-v2";

export type OrgSettings = {
  orgName: string;
  orgBio: string;
  orgEmail: string;
  showEmail: boolean;
  street: string;
  city: string;
  province: string;
  postal: string;
  currency: string;
};

export const DEFAULT_SETTINGS: OrgSettings = {
  orgName: "Dawnform Inc.",
  orgBio: "We build the tools teams reach for every day.",
  orgEmail: "support@dawnform.example",
  showEmail: true,
  street: "4820 Rue Saint-Denis",
  city: "Montréal",
  province: "Quebec",
  postal: "H2J 2L6",
  currency: "CAD - Canadian Dollar",
};

type Persisted = { version: 1; settings: OrgSettings };

function sanitize(input: Partial<OrgSettings> | undefined): OrgSettings {
  const text = (key: keyof OrgSettings, fallback: string) =>
    typeof input?.[key] === "string" ? (input[key] as string) : fallback;
  return {
    orgName: text("orgName", DEFAULT_SETTINGS.orgName),
    orgBio: text("orgBio", DEFAULT_SETTINGS.orgBio),
    orgEmail: text("orgEmail", DEFAULT_SETTINGS.orgEmail),
    showEmail: typeof input?.showEmail === "boolean" ? input.showEmail : DEFAULT_SETTINGS.showEmail,
    street: text("street", DEFAULT_SETTINGS.street),
    city: text("city", DEFAULT_SETTINGS.city),
    province: text("province", DEFAULT_SETTINGS.province),
    postal: text("postal", DEFAULT_SETTINGS.postal),
    currency: text("currency", DEFAULT_SETTINGS.currency),
  };
}

function load(): OrgSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Persisted;
    if (parsed?.version !== 1 || typeof parsed.settings !== "object" || !parsed.settings) {
      return DEFAULT_SETTINGS;
    }
    return sanitize(parsed.settings);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let state: OrgSettings = load();
const listeners = new Set<() => void>();

function emit(persist: boolean) {
  if (persist && typeof window !== "undefined") {
    try {
      const payload: Persisted = { version: 1, settings: state };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors — the in-memory state is still correct for this session
    }
  }
  for (const listener of listeners) listener();
}

export function useSettings(): OrgSettings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type SettingsErrors = Partial<Record<keyof OrgSettings, string>>;

/** Field-level rules, shared by the form's live validation and the Save gate. */
export function validateSettings(draft: OrgSettings): SettingsErrors {
  const errors: SettingsErrors = {};
  if (draft.orgName.trim().length < 2) {
    errors.orgName = "Use at least 2 characters.";
  } else if (draft.orgName.trim().length > 60) {
    errors.orgName = "Keep the name under 60 characters.";
  }
  if (draft.orgBio.length > 240) {
    errors.orgBio = `Keep the bio under 240 characters (${draft.orgBio.length} now).`;
  }
  if (!EMAIL_RE.test(draft.orgEmail.trim())) {
    errors.orgEmail = "Enter a valid email address.";
  }
  if (draft.postal.trim() && !/^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/.test(draft.postal.trim())) {
    errors.postal = "Use 3–12 letters, numbers, spaces or hyphens.";
  }
  return errors;
}

export function saveSettings(draft: OrgSettings): { ok: boolean; errors: SettingsErrors } {
  const errors = validateSettings(draft);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  state = sanitize(draft);
  emit(true);
  return { ok: true, errors };
}

/** Drops the stored profile and returns to the shipped defaults. */
export function resetSettings(): void {
  state = DEFAULT_SETTINGS;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  emit(false);
}

export function isDirty(draft: OrgSettings, saved: OrgSettings): boolean {
  return (Object.keys(saved) as (keyof OrgSettings)[]).some((key) => draft[key] !== saved[key]);
}

/** Used by the shell's "Reset demo data" affordance so settings are not forgotten. */
export function resetAllDemoData() {
  resetSettings();
}

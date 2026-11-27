import { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_SKIN, isSkinId, type SkinId } from "./skins";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  toggle: () => void;
  skin: SkinId;
  setSkin: (skin: SkinId) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggle: () => {},
  skin: DEFAULT_SKIN,
  setSkin: () => {},
});

const THEME_KEY = "dawnform-theme";
const SKIN_KEY = "dawnform-skin";

function readPreference(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Storage may be unavailable in private browsing, embedded contexts, or restricted origins.
    return null;
  }
}

function writePreference(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Theme selection remains functional for this session when persistence is denied.
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readPreference(THEME_KEY) === "dark" ? "dark" : "light");

  const [skin, setSkin] = useState<SkinId>(() => {
    const stored = readPreference(SKIN_KEY);
    return isSkinId(stored) ? stored : DEFAULT_SKIN;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.dataset.theme = theme === "dark" ? "dark" : "default";
    writePreference(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.skin = skin;
    writePreference(SKIN_KEY, skin);
  }, [skin]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
        skin,
        setSkin,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

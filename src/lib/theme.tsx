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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof localStorage === "undefined") return "light";
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "dark" ? "dark" : "light";
  });

  const [skin, setSkin] = useState<SkinId>(() => {
    if (typeof localStorage === "undefined") return DEFAULT_SKIN;
    const stored = localStorage.getItem(SKIN_KEY);
    return isSkinId(stored) ? stored : DEFAULT_SKIN;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.dataset.theme = theme === "dark" ? "dark" : "default";
    if (typeof localStorage !== "undefined") localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.skin = skin;
    if (typeof localStorage !== "undefined") localStorage.setItem(SKIN_KEY, skin);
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

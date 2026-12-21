import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import type { Locale } from "../../shared/types";
import { LOCALES, MESSAGES, type MessageKey } from "./i18n";

type Theme = "light" | "dark";

// Matches the browser chrome to the page canvas in each theme.
const THEME_COLOR: Record<Theme, string> = { light: "#f3f5f8", dark: "#07080a" };

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the choice just won't survive a reload.
  }
}

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

interface Preferences {
  lang: Locale;
  theme: Theme;
  setLang: (lang: Locale) => void;
  /** `origin` (viewport px) is where the new theme spreads from: the button that was pressed. */
  toggleTheme: (origin?: { x: number; y: number }) => void;
  t: Translate;
}

const PreferencesContext = createContext<Preferences | null>(null);

/** Language and colour theme, remembered per browser. index.html applies both before first paint. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Locale>(() => stored("lang", LOCALES, "en"));
  const [theme, setTheme] = useState<Theme>(() => stored<Theme>("theme", ["light", "dark"], "dark"));

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => applyTheme(theme), [theme]);

  const setLang = useCallback((next: Locale) => {
    setLangState(next);
    store("lang", next);
  }, []);

  // The new theme opens as a circle growing out of the toggle, over a snapshot of the old one
  // (View Transitions). Without that API, or with reduced motion, it simply switches.
  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    const next: Theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    store("theme", next);
    const swap = () => {
      flushSync(() => setTheme(next));
      applyTheme(next);
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.startViewTransition(swap).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
  }, []);

  const t = useCallback<Translate>(
    (key, vars) => {
      const text = MESSAGES[lang][key] ?? MESSAGES.en[key];
      return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match)) : text;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, theme, setLang, toggleTheme, t }), [lang, theme, setLang, toggleTheme, t]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences must be used inside <PreferencesProvider>");
  return value;
}

export const useT = () => usePreferences().t;

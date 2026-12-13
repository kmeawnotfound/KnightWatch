import { setShaderEnergy, setShaderTheme } from "./shader-bg";

export type ThemeId = "obsidian" | "aether" | "crimson" | "alabaster";

export interface ThemeSpec {
  id: ThemeId;
  label: string;
  swatch: string;
  isLight: boolean;
  vars: Record<string, string>;
  shader: {
    bg: string;
    primary: string;
    secondary: string;
  };
}

const STORAGE_KEY = "knightwatch:theme";

export const THEMES: Record<ThemeId, ThemeSpec> = {
  obsidian: {
    id: "obsidian",
    label: "Obsidian Brass",
    swatch: "#e6b85c",
    isLight: false,
    vars: {
      "--bg": "#07090d",
      "--bg-elevated": "rgba(13, 17, 24, 0.86)",
      "--bg-surface": "rgba(18, 24, 34, 0.92)",
      "--bg-inset": "rgba(9, 13, 19, 0.85)",
      "--border": "rgba(255, 255, 255, 0.09)",
      "--border-strong": "rgba(255, 255, 255, 0.17)",
      "--border-soft": "rgba(255, 255, 255, 0.055)",
      "--text": "#eef2f7",
      "--muted": "#9aa6b8",
      "--muted-2": "#6b788d",
      "--gold": "#e6b85c",
      "--gold-bright": "#f2cd7c",
      "--gold-deep": "#b88732",
      "--gold-ink": "#151006",
      "--teal": "#2dd4bf",
    },
    shader: { bg: "#07090d", primary: "#e6b85c", secondary: "#2dd4bf" },
  },
  aether: {
    id: "aether",
    label: "Aether Cyan",
    swatch: "#38bdf8",
    isLight: false,
    vars: {
      "--bg": "#040914",
      "--bg-elevated": "rgba(9, 16, 30, 0.86)",
      "--bg-surface": "rgba(14, 23, 42, 0.92)",
      "--bg-inset": "rgba(6, 11, 22, 0.86)",
      "--border": "rgba(148, 197, 255, 0.11)",
      "--border-strong": "rgba(148, 197, 255, 0.22)",
      "--border-soft": "rgba(148, 197, 255, 0.065)",
      "--text": "#ecf3fc",
      "--muted": "#95abc9",
      "--muted-2": "#607799",
      "--gold": "#38bdf8",
      "--gold-bright": "#7dd3fc",
      "--gold-deep": "#0284c7",
      "--gold-ink": "#04121f",
      "--teal": "#34d399",
    },
    shader: { bg: "#040914", primary: "#38bdf8", secondary: "#818cf8" },
  },
  crimson: {
    id: "crimson",
    label: "Grandmaster Noir",
    swatch: "#fb7185",
    isLight: false,
    vars: {
      "--bg": "#0b0608",
      "--bg-elevated": "rgba(20, 12, 16, 0.86)",
      "--bg-surface": "rgba(28, 16, 22, 0.92)",
      "--bg-inset": "rgba(14, 8, 11, 0.86)",
      "--border": "rgba(255, 200, 210, 0.095)",
      "--border-strong": "rgba(255, 200, 210, 0.19)",
      "--border-soft": "rgba(255, 200, 210, 0.055)",
      "--text": "#f7eef0",
      "--muted": "#b89ca4",
      "--muted-2": "#7f666e",
      "--gold": "#f472b6",
      "--gold-bright": "#f9a8d4",
      "--gold-deep": "#be185d",
      "--gold-ink": "#1f0812",
      "--teal": "#f59e0b",
    },
    shader: { bg: "#0b0608", primary: "#f472b6", secondary: "#f59e0b" },
  },
  alabaster: {
    id: "alabaster",
    label: "Alabaster Studio",
    swatch: "#b47b19",
    isLight: true,
    vars: {
      "--bg": "#f4f2ec",
      "--bg-elevated": "rgba(255, 255, 255, 0.88)",
      "--bg-surface": "rgba(248, 246, 240, 0.96)",
      "--bg-inset": "rgba(241, 238, 230, 0.9)",
      "--border": "rgba(20, 24, 32, 0.11)",
      "--border-strong": "rgba(20, 24, 32, 0.22)",
      "--border-soft": "rgba(20, 24, 32, 0.07)",
      "--text": "#151922",
      "--muted": "#505a6b",
      "--muted-2": "#768194",
      "--gold": "#b47b19",
      "--gold-bright": "#c88d26",
      "--gold-deep": "#8b5d0f",
      "--gold-ink": "#ffffff",
      "--teal": "#0d9488",
    },
    shader: { bg: "#f4f2ec", primary: "#b47b19", secondary: "#0d9488" },
  },
};

let activeTheme: ThemeId = "obsidian";

export function applyTheme(id: ThemeId): void {
  const spec = THEMES[id] || THEMES.obsidian;
  activeTheme = spec.id;
  const root = document.documentElement;
  root.classList.toggle("theme-light", spec.isLight);
  root.dataset.theme = spec.id;

  Object.entries(spec.vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });

  setShaderTheme(spec.shader.bg, spec.shader.primary, spec.shader.secondary, spec.isLight);

  document.querySelectorAll<HTMLButtonElement>("[data-theme-choice]").forEach((btn) => {
    const active = btn.dataset.themeChoice === spec.id;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  try {
    window.localStorage.setItem(STORAGE_KEY, spec.id);
  } catch {
    /* ignore storage errors */
  }
}

export function reactToReportScore(score: number | null): void {
  if (score === null) {
    setShaderEnergy(0.25);
    document.documentElement.style.removeProperty("--signal-aura");
    return;
  }
  const clamped = Math.max(0, Math.min(100, score));
  setShaderEnergy(0.2 + (clamped / 100) * 0.78);

  if (clamped >= 70) {
    document.documentElement.style.setProperty("--signal-aura", "rgba(248, 113, 113, 0.12)");
  } else if (clamped >= 45) {
    document.documentElement.style.setProperty("--signal-aura", "rgba(245, 158, 11, 0.1)");
  } else {
    document.documentElement.style.setProperty("--signal-aura", "rgba(52, 211, 153, 0.09)");
  }
}

export function initThemes(): void {
  let saved: ThemeId = "obsidian";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    if (raw && raw in THEMES) saved = raw;
  } catch {
    /* ignore */
  }
  applyTheme(saved);

  document.querySelectorAll<HTMLButtonElement>("[data-theme-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.themeChoice as ThemeId;
      if (next in THEMES) applyTheme(next);
    });
  });
}

export function getActiveTheme(): ThemeSpec {
  return THEMES[activeTheme];
}

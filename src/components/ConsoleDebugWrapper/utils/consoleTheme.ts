import { cn } from "@/lib/utils";
import type { ConsoleConfig } from "../types/console-config";

const THEME_STORAGE_KEY = "cdw-console-theme";

export function readStoredTheme(): ConsoleConfig["theme"] {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return "dark";
}

export function storeTheme(theme: ConsoleConfig["theme"]) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore write failures; the in-memory theme still applies.
  }
}

/** Classes that scope console tokens and the dark palette to this subtree. */
export function consoleThemeClass(
  theme: ConsoleConfig["theme"],
  className?: string
) {
  return cn("cdw-console", theme === "dark" && "cdw-dark dark", className);
}

const ROW_CLASS: Record<string, string> = {
  error: "cdw-row-error",
  warn: "cdw-row-warn",
  info: "cdw-row-info",
  debug: "cdw-row-debug",
  log: "cdw-row-log",
};

const BADGE_CLASS: Record<string, string> = {
  error: "cdw-badge-error",
  warn: "cdw-badge-warn",
  info: "cdw-badge-info",
  debug: "cdw-badge-debug",
  log: "cdw-badge-log",
};

const CHIP_CLASS: Record<string, string> = {
  all: "cdw-chip-all",
  error: "cdw-chip-error",
  warn: "cdw-chip-warn",
  info: "cdw-chip-info",
  debug: "cdw-chip-debug",
  log: "cdw-chip-log",
};

export function logRowClass(level: string) {
  return cn("cdw-row", ROW_CLASS[level] ?? ROW_CLASS.log);
}

export function logBadgeClass(level: string) {
  return cn("cdw-badge", BADGE_CLASS[level] ?? BADGE_CLASS.log);
}

export function filterChipClass(level: string) {
  return cn("cdw-chip", CHIP_CLASS[level] ?? CHIP_CLASS.all);
}

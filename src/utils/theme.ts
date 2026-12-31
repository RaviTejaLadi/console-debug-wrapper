import clsx from "clsx";
import type { ConsoleConfig, ConsoleLevel, ConsoleTheme } from "../types";

export const CONFIG_STORAGE_KEY = "cdw-console-config";
export const THEME_STORAGE_KEY = "cdw-console-theme";

export const DEFAULT_REDACT_KEYS = [
  "password",
  "passwd",
  "token",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "apikey",
  "api_key",
  "secret",
  "clientsecret",
  "cookie",
  "set-cookie",
];

export const DEFAULT_CONFIG: ConsoleConfig = {
  maxLogs: 1000,
  autoScroll: true,
  showTimestamp: true,
  timestampFormat: "time",
  showSource: true,
  showStackTrace: true,
  theme: "dark",
  panelMode: "popover",
  position: "bottom-right",
  density: "comfortable",
  groupRepeated: true,
  wordWrap: true,
  preserveLogs: false,
  enableCommandLine: false,
  redactKeys: DEFAULT_REDACT_KEYS,
};

export function readStoredTheme(): ConsoleTheme {
  if (typeof window === "undefined") return "dark";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Ignore storage access errors in private/sandboxed frames.
  }
  return "dark";
}

export function storeTheme(theme: ConsoleTheme): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore write failures; in-memory theme still applies.
  }
}

export function readStoredConfig(): Partial<ConsoleConfig> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Partial<ConsoleConfig>;
    }
  } catch {
    // Ignore invalid JSON or storage restrictions.
  }
  return {};
}

export function storeConfig(config: ConsoleConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    window.localStorage.setItem(THEME_STORAGE_KEY, config.theme);
  } catch {
    // Ignore quota or privacy errors.
  }
}

/**
 * Class string that scopes both `.kalki-ui` component styling and `.cdw-console`
 * independent light/dark tokens to the rendered subtree.
 */
export function consoleThemeClass(theme: ConsoleTheme, className?: string): string {
  return clsx("kalki-ui", "cdw-console", theme === "dark" && "dark", className);
}

/** Badge variant mapping for Kalki UI `Badge`. */
export const LEVEL_BADGE_VARIANT: Record<
  ConsoleLevel,
  "secondary" | "info" | "warning" | "danger" | "help"
> = {
  log: "secondary",
  info: "info",
  warn: "warning",
  error: "danger",
  debug: "help",
};

export const LEVEL_LABELS: Record<ConsoleLevel, string> = {
  log: "LOG",
  info: "INFO",
  warn: "WARN",
  error: "ERROR",
  debug: "DEBUG",
};

export const CONSOLE_LEVELS: ConsoleLevel[] = [
  "log",
  "info",
  "warn",
  "error",
  "debug",
];

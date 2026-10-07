export type DocsTheme = "system" | "light" | "dark";

export const DOCS_THEME_KEY = "cdw-docs-theme";

export function readDocsTheme(): DocsTheme {
  try {
    const stored = localStorage.getItem(DOCS_THEME_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Storage can be blocked; fall back to the system theme.
  }
  return "system";
}

export function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveDocsTheme(theme: DocsTheme): "light" | "dark" {
  if (theme === "system") return systemPrefersDark() ? "dark" : "light";
  return theme;
}

export function applyDocsTheme(theme: DocsTheme) {
  const resolved = resolveDocsTheme(theme);
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
}

export function storeDocsTheme(theme: DocsTheme) {
  try {
    localStorage.setItem(DOCS_THEME_KEY, theme);
  } catch {
    // The in-memory choice still applies for this visit.
  }
}

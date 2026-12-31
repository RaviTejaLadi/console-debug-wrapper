# @kalki/console-debug-wrapper

A production-ready floating, dockable, and embeddable React developer console built **exclusively with Kalki UI**.

Captures `console` output, uncaught errors, unhandled promise rejections, tables, nested groups, timers, and counters—with live search (plain text, case-sensitive, regex), repeat collapsing (`×N`), pin/bookmark filters, sensitive-key redaction, interactive JSON inspection, export to JSON/CSV/TXT, opt-in REPL command bar, and independent light/dark theming.

## Features

- **Kalki UI native** — built exclusively with `kalki-ui` components (no extra UI kits or Radix copies)
- **Safe by default** — auto-enables on `localhost`, `127.0.0.1`, `::1`, and `*.local`; hidden on public hosts unless `enabled` is passed
- **Full console coverage** — `log`, `info`, `warn`, `error`, `debug`, `trace`, `table`, `dir`, `dirxml`, `group`, `groupCollapsed`, `groupEnd`, `assert`, `count`, `countReset`, `time`, `timeEnd`, `timeLog`, `clear`, `window.onerror`, and `unhandledrejection`
- **Dockable & resizable layouts** — floating popover, bottom dock, right dock, and fullscreen modes (responsive bottom-sheet on mobile)
- **Security redaction** — configurable `redactKeys` replaces secrets (`password`, `token`, `authorization`, `apiKey`, etc.) with `[REDACTED]`
- **Smart filtering** — level chips with live counts, method dropdown, text/case/regex search with highlighting, and pinned-only view
- **Structured inspection** — `console.table()` rendered with Kalki UI `Table`; objects, Maps, Sets, BigInts, Dates, Errors, and circular refs safely inspected with `JsonViewer`
- **Pause, preserve & export** — pause/resume capture, persist logs across reloads in `sessionStorage`, and export filtered logs to JSON, CSV, or plain text
- **Error Boundary & Hooks** — exports `ConsoleErrorBoundary`, `DebugConsolePanel`, `useConsoleLogs`, `useConsoleConfig`, and `consoleInterceptor`
- **Opt-in REPL** — interactive JavaScript command bar with history (`enableCommandLine={true}`)
- **Next.js / RSC ready** — entry begins with `"use client";`

## Install

```bash
npm install @kalki/console-debug-wrapper kalki-ui react react-dom
```

## Quick start

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "kalki-ui/styles.css";
import "@kalki/console-debug-wrapper/styles.css";
import { ConsoleDebugWrapper } from "@kalki/console-debug-wrapper";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConsoleDebugWrapper>
      <App />
    </ConsoleDebugWrapper>
  </StrictMode>
);
```

## Documentation

The separate interactive documentation site lives in `../console-debug-wrapper-docs/`.

## Scripts

```bash
npm run dev        # Watch library build
npm run build      # Build ESM, CJS, CSS, and .d.ts into dist/
npm run typecheck  # Type-check source and tests
npm run lint       # Lint with ESLint
npm test           # Run Vitest unit tests
```

## License

MIT

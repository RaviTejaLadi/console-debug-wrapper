# @kalki/console-debug-wrapper

A floating React console for development. It captures `console` output, uncaught errors, and unhandled promise rejections, then shows them in a filterable panel with its own light and dark themes.

On `localhost` the panel is on. On a public hostname it stays off unless you pass `enabled`.

## Install

```bash
npm install @kalki/console-debug-wrapper react react-dom
```

React 18 or newer is required. Styles, icons, and the small set of UI primitives the panel uses are bundled.

## Quick start

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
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

Open the panel from the button at the bottom right, or press `` ` ``.

The ES module imports its stylesheet. The UMD build does not, so add this import if you use `require`, or if your bundler skips CSS inside dependencies:

```tsx
import "@kalki/console-debug-wrapper/style.css";
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | required | Application content. Always rendered. |
| `enabled` | `boolean` | localhost only | Force the console on or off. |
| `defaultConfig` | `Partial<ConsoleConfig>` | see below | Initial settings. |

`enabled` defaults to on for `localhost`, `127.0.0.1`, `::1`, and `*.local`. Everywhere else it defaults to off and `console` is left alone.

To follow your bundler’s dev flag exactly, set it in your own source:

```tsx
<ConsoleDebugWrapper enabled={import.meta.env.DEV}>
  <App />
</ConsoleDebugWrapper>
```

### `defaultConfig`

| Field | Type | Default |
| --- | --- | --- |
| `maxLogs` | `number` | `1000` |
| `autoScroll` | `boolean` | `true` |
| `showTimestamp` | `boolean` | `true` |
| `showStackTrace` | `boolean` | `true` |
| `theme` | `"light" \| "dark"` | `"dark"`, or the theme last saved in the browser |

The gear menu can change these at runtime. The theme is stored in `localStorage` under `cdw-console-theme`.

## Keyboard shortcuts

Shortcuts do nothing while an input, textarea, or content-editable element is focused.

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Toggle console | `` ` `` | `` ` `` |
| Close console | `Escape` | `Escape` |
| Clear logs | `Ctrl + K` | `Cmd + K` |
| Copy visible logs | `Ctrl + Shift + C` | `Cmd + Shift + C` |
| Export visible logs | `Ctrl + Shift + E` | `Cmd + Shift + E` |

## What it captures

`log`, `info`, `warn`, `error`, `debug`, `table`, `dir`, `dirxml`, `trace`, `group`, `groupCollapsed`, `groupEnd`, `assert` (only when the check fails), `count`, `countReset`, `time`, `timeEnd`, `timeLog`, `window` errors, and unhandled rejections.

The original methods still run, so browser devtools keep their output. Objects are shown as highlighted JSON. You can search, filter by level, copy, export JSON, and clear.

## Theming

The panel theme is independent of the page. Switch it from the header or from Appearance in settings. Both themes cover log levels, filters, settings, and syntax colors.

## Framework notes

The component uses state and browser APIs, so it has to render on the client. The package entry begins with the React Server Components client directive. In Next.js, import it from a client component.

## Exports

```ts
import { ConsoleDebugWrapper } from "@kalki/console-debug-wrapper";
import type {
  ConsoleConfig,
  ConsoleDebugWrapperProps,
  ConsoleEntry,
} from "@kalki/console-debug-wrapper";
```

## Scripts in this repository

```bash
npm run dev          # documentation site
npm run build        # library build in dist/
npm run build:site   # static documentation site in site/
```

## License

MIT

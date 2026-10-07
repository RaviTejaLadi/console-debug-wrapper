import { useEffect, useState } from "react";
import { Check, Copy, Monitor, Moon, Sun } from "lucide-react";
import UsageExample from "../components/UsageExample";
import { applyDocsTheme, readDocsTheme, storeDocsTheme, type DocsTheme } from "./theme";

const sections = [
  { id: "overview", label: "Overview" },
  { id: "install", label: "Install" },
  { id: "quick-start", label: "Quick start" },
  { id: "playground", label: "Playground" },
  { id: "props", label: "Props" },
  { id: "settings", label: "Settings" },
  { id: "shortcuts", label: "Shortcuts" },
  { id: "capture", label: "Captured output" },
  { id: "theming", label: "Theming" },
  { id: "production", label: "Production" },
  { id: "types", label: "Types" },
];

const installSnippet = `npm install @kalki/console-debug-wrapper react react-dom`;

const usageSnippet = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConsoleDebugWrapper } from "@kalki/console-debug-wrapper";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConsoleDebugWrapper>
      <App />
    </ConsoleDebugWrapper>
  </StrictMode>
);`;

const enabledSnippet = `import { ConsoleDebugWrapper } from "@kalki/console-debug-wrapper";

export function Root() {
  return (
    <ConsoleDebugWrapper
      enabled={import.meta.env.DEV}
      defaultConfig={{ theme: "light", maxLogs: 500, showTimestamp: true }}
    >
      <App />
    </ConsoleDebugWrapper>
  );
}`;

const cssSnippet = `import "@kalki/console-debug-wrapper/style.css";`;

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="font-mono text-[11px] uppercase tracking-wide text-zinc-400">
          {label ?? "example"}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-300 hover:bg-white/10"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const themeOptions: { id: DocsTheme; label: string; icon: typeof Sun }[] = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

function DocsPage() {
  const [theme, setTheme] = useState<DocsTheme>(() => readDocsTheme());

  useEffect(() => {
    applyDocsTheme(theme);
    storeDocsTheme(theme);
    if (theme !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyDocsTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-foreground font-mono text-xs text-background">
              {">_"}
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight">Console Debug Wrapper</p>
              <p className="text-xs text-muted-foreground">@kalki/console-debug-wrapper</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="flex rounded-full border border-border bg-muted p-0.5"
              role="group"
              aria-label="Color theme"
            >
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const selected = theme === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    title={`${option.label} theme`}
                    onClick={() => setTheme(option.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${
                      selected
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span className="hidden sm:inline">{option.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              v0.1.0
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[180px_minmax(0,1fr)]">
        <nav className="lg:sticky lg:top-20 lg:self-start">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            On this page
          </p>
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block whitespace-nowrap rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 space-y-16">
          <section id="overview" className="scroll-mt-24 space-y-4">
            <p className="text-sm font-medium text-muted-foreground">Development console for React</p>
            <h1 className="max-w-2xl text-4xl font-semibold tracking-tight">
              See every console call without leaving the page.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground">
              Wrap your app once. Logs, warnings, errors, tables, groups, timers, and unhandled
              exceptions show up in a floating panel with search, filters, copy, and export.
              On a public hostname the panel stays out of the production UI unless you opt in.
            </p>
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                ["Dev by default", "Visible on localhost. Hidden on deployed hosts."],
                ["Light and dark", "The panel has its own theme, separate from the page."],
                ["No extra UI kit", "React and React DOM are the only packages you install."],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl border border-border bg-muted/40 p-4">
                  <dt className="text-sm font-semibold">{title}</dt>
                  <dd className="mt-1 text-sm leading-6 text-muted-foreground">{body}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section id="install" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Install</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              The package bundles its own styles, icons, and dialog primitives. Your app only needs React 18 or newer.
            </p>
            <CodeBlock label="terminal" code={installSnippet} />
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              The ES module loads its stylesheet. Add this import yourself if you use the UMD build,
              or if your bundler skips CSS that comes from dependencies:
            </p>
            <CodeBlock label="src/main.tsx" code={cssSnippet} />
          </section>

          <section id="quick-start" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Quick start</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Mount the wrapper at the root, outside your routes, so it can catch logs from the whole tree.
              Put it in <code className="font-mono text-foreground">main.tsx</code> or <code className="font-mono text-foreground">index.tsx</code>.
            </p>
            <CodeBlock label="src/main.tsx" code={usageSnippet} />
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Pass <code className="font-mono text-foreground">enabled</code> when you want an explicit on/off switch,
              and <code className="font-mono text-foreground">defaultConfig</code> for the first settings the panel opens with.
            </p>
            <CodeBlock label="explicit setup" code={enabledSnippet} />
          </section>

          <section id="playground" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Playground</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              This page is already wrapped in the component. Generate a few messages, then open the console.
            </p>
            <UsageExample />
          </section>

          <section id="props" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Props</h2>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Prop</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Default</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs">children</td>
                    <td className="px-4 py-3 font-mono text-xs">ReactNode</td>
                    <td className="px-4 py-3 text-muted-foreground">required</td>
                    <td className="px-4 py-3">Your application. It always renders, whether the console is visible or not.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs">enabled</td>
                    <td className="px-4 py-3 font-mono text-xs">boolean</td>
                    <td className="px-4 py-3 text-muted-foreground">localhost only</td>
                    <td className="px-4 py-3">
                      Force the panel on or off. Leave it unset to show the console on localhost, 127.0.0.1, and <span className="font-mono">*.local</span>.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs">defaultConfig</td>
                    <td className="px-4 py-3 font-mono text-xs">Partial&lt;ConsoleConfig&gt;</td>
                    <td className="px-4 py-3 text-muted-foreground">built-in defaults</td>
                    <td className="px-4 py-3">Initial settings. Later changes in the settings menu are kept for the session, and the theme is saved in the browser.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="settings" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              These fields live on <code className="font-mono text-foreground">defaultConfig</code> and in the gear menu.
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Field</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Default</th>
                    <th className="px-4 py-3 font-medium">What it does</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    ["maxLogs", "number", "1000", "Drops the oldest entries after this limit. Choices in the menu are 100, 200, 500, 1000, and 2000."],
                    ["autoScroll", "boolean", "true", "Keeps the newest log in view."],
                    ["showTimestamp", "boolean", "true", "Prints the time on each row, including milliseconds."],
                    ["showStackTrace", "boolean", "true", "Lets error rows expand a stack trace."],
                    ["theme", '"light" | "dark"', '"dark"', "Panel theme. A saved choice in localStorage wins when you do not pass a theme."],
                  ].map(([field, type, fallback, detail]) => (
                    <tr key={field}>
                      <td className="px-4 py-3 font-mono text-xs">{field}</td>
                      <td className="px-4 py-3 font-mono text-xs">{type}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{fallback}</td>
                      <td className="px-4 py-3">{detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="shortcuts" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Keyboard shortcuts</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Shortcuts are ignored while focus is in an input, textarea, or content-editable element.
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Windows / Linux</th>
                    <th className="px-4 py-3 font-medium">macOS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    ["Toggle console", "`", "`"],
                    ["Close console", "Escape", "Escape"],
                    ["Clear logs", "Ctrl + K", "Cmd + K"],
                    ["Copy visible logs", "Ctrl + Shift + C", "Cmd + Shift + C"],
                    ["Export visible logs", "Ctrl + Shift + E", "Cmd + Shift + E"],
                  ].map(([action, win, mac]) => (
                    <tr key={action}>
                      <td className="px-4 py-3">{action}</td>
                      <td className="px-4 py-3 font-mono text-xs">{win}</td>
                      <td className="px-4 py-3 font-mono text-xs">{mac}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="capture" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Captured output</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              The original console methods still run, so the browser devtools keep working. Each call is also stored in the panel.
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {[
                ["log, info, warn, error, debug", "Standard levels, with color and an icon."],
                ["table, dir, dirxml, trace", "Shown with the method name on the row."],
                ["group, groupCollapsed, groupEnd", "Group boundaries are recorded as their own rows."],
                ["assert", "Recorded only when the condition is false."],
                ["count, countReset", "Counter calls are kept like any other log."],
                ["time, timeEnd, timeLog", "Timer calls are recorded and still reach the browser console."],
                ["window error", "Uncaught errors include the message and stack when the browser provides one."],
                ["unhandledrejection", "Rejected promises that nobody caught."],
              ].map(([title, body]) => (
                <li key={title} className="rounded-xl border border-border px-4 py-3">
                  <p className="font-mono text-xs">{title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                </li>
              ))}
            </ul>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Objects and arrays are formatted as highlighted JSON. Strings, numbers, booleans, dates, functions, and errors keep distinct colors in both themes.
              Use the header actions to copy the filtered list, download it as JSON, or clear it.
            </p>
          </section>

          <section id="theming" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Theming</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              The console does not follow the host page’s color scheme. It carries its own light and dark palettes, so a light marketing site can still open a dark console.
              Switch with the sun or moon button in the header, or with Appearance in settings. The choice is stored under the key <code className="font-mono text-foreground">cdw-console-theme</code>.
            </p>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Level colors stay readable in both modes: red for errors, amber for warnings, sky for info, and violet for debug. JSON keys, strings, and numbers use the same idea.
            </p>
          </section>

          <section id="production" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Production behavior</h2>
            <div className="max-w-2xl space-y-3 text-sm leading-6 text-muted-foreground">
              <p>
                If you omit <code className="font-mono text-foreground">enabled</code>, the debug UI renders only when the page hostname is <code className="font-mono text-foreground">localhost</code>, <code className="font-mono text-foreground">127.0.0.1</code>, <code className="font-mono text-foreground">::1</code>, or a <code className="font-mono text-foreground">.local</code> host.
                On any other host the wrapper returns your children and does not patch <code className="font-mono text-foreground">console</code>.
              </p>
              <p>
                A preview server on localhost still shows the console. A deployed site does not. To show it on a staging domain, pass <code className="font-mono text-foreground">enabled</code> from your own environment flag:
              </p>
            </div>
            <CodeBlock
              label="staging"
              code={`<ConsoleDebugWrapper enabled={import.meta.env.DEV}>\n  <App />\n</ConsoleDebugWrapper>`}
            />
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              That expression lives in your application source, so your bundler can remove the console from a production build when the flag is false. The component must run on the client. In Next.js, import it from a client component. The published entry already starts with the client directive.
            </p>
          </section>

          <section id="types" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Types</h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              <code className="font-mono text-foreground">ConsoleDebugWrapper</code>, <code className="font-mono text-foreground">ConsoleDebugWrapperProps</code>, <code className="font-mono text-foreground">ConsoleConfig</code>, and <code className="font-mono text-foreground">ConsoleEntry</code> are exported from the package entry.
            </p>
            <CodeBlock
              label="types"
              code={`import type {\n  ConsoleConfig,\n  ConsoleEntry,\n} from "@kalki/console-debug-wrapper";\n\ninterface ConsoleConfig {\n  maxLogs: number;\n  autoScroll: boolean;\n  showTimestamp: boolean;\n  showStackTrace: boolean;\n  theme: "light" | "dark";\n}\n\ninterface ConsoleEntry {\n  id: string;\n  timestamp: Date;\n  level: "log" | "error" | "warn" | "info" | "debug";\n  method?: string;\n  args: any[];\n  stack?: string;\n}`}
            />
          </section>
        </main>
      </div>
    </div>
  );
}

export default DocsPage;

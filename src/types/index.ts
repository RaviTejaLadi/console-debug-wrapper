import type { ReactNode } from "react";

/** Supported log severity levels. */
export type ConsoleLevel = "log" | "info" | "warn" | "error" | "debug";

/** Console display theme (independent of host page theme). */
export type ConsoleTheme = "light" | "dark";

/** Corner position for the floating launcher button and popover panel. */
export type ConsolePosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left";

/** Panel layout mode. */
export type ConsolePanelMode =
  | "popover"
  | "dock-bottom"
  | "dock-right"
  | "fullscreen";

/** Row density mode. */
export type ConsoleDensity = "comfortable" | "compact";

/** Timestamp display style. */
export type TimestampFormat = "time" | "relative" | "iso" | "off";

/** Supported log export formats. */
export type ExportFormat = "json" | "csv" | "text";

/** Methods intercepted on the global `console` object. */
export type ConsoleMethodName =
  | "log"
  | "error"
  | "warn"
  | "info"
  | "debug"
  | "trace"
  | "table"
  | "group"
  | "groupCollapsed"
  | "groupEnd"
  | "dir"
  | "dirxml"
  | "assert"
  | "count"
  | "countReset"
  | "time"
  | "timeEnd"
  | "timeLog"
  | "clear";

/** Captured console entry record. */
export interface ConsoleEntry {
  /** Unique entry identifier. */
  id: string;
  /** Capture timestamp. */
  timestamp: Date;
  /** Normalized log severity level. */
  level: ConsoleLevel;
  /** Original console method or event source (e.g. `table`, `window.onerror`, `unhandledrejection`, `repl`). */
  method?: string;
  /** Arguments passed to the console method (redacted when `redactKeys` matches). */
  args: unknown[];
  /** Captured stack trace when available (errors, traces, assertions). */
  stack?: string;
  /** Best-effort call site (`file.tsx:42`). */
  source?: string;
  /** Duration in milliseconds for `timeLog` / `timeEnd`. */
  durationMs?: number;
  /** Counter value for `count` / `countReset`. */
  count?: number;
  /** Optional custom tag / namespace for programmatic entries. */
  tag?: string;
  /** True when entry was restored from `sessionStorage` via `preserveLogs`. */
  persisted?: boolean;
}

/** Processed display entry with repeat aggregation and group metadata. */
export interface ProcessedConsoleEntry {
  entry: ConsoleEntry;
  /** Number of consecutive identical occurrences collapsed into this row. */
  repeatCount: number;
  /** Active group nesting depth (0 = root level). */
  groupDepth: number;
  /** Group identifier when this row starts a `group` or `groupCollapsed`. */
  groupId?: string;
  /** Ancestor group IDs enclosing this row. */
  ancestorGroupIds: string[];
  /** Whether this row represents a group header. */
  isGroupStart: boolean;
  /** Whether this row represents a group closing marker. */
  isGroupEnd: boolean;
  /** True if the group started collapsed via `console.groupCollapsed`. */
  defaultCollapsed: boolean;
}

/** Runtime configuration for the console panel. */
export interface ConsoleConfig {
  /** Maximum number of entries retained in memory. @default 1000 */
  maxLogs: number;
  /** Automatically keep newest log scrolled into view. @default true */
  autoScroll: boolean;
  /** Show timestamps on each row. @default true */
  showTimestamp: boolean;
  /** Timestamp formatting style. @default "time" */
  timestampFormat: TimestampFormat;
  /** Show source file and line numbers when available. @default true */
  showSource: boolean;
  /** Allow expanding stack traces on error/trace rows. @default true */
  showStackTrace: boolean;
  /** Independent panel color theme. @default "dark" */
  theme: ConsoleTheme;
  /** Panel docking/display mode. @default "popover" */
  panelMode: ConsolePanelMode;
  /** Corner position for launcher button & popover. @default "bottom-right" */
  position: ConsolePosition;
  /** Row density. @default "comfortable" */
  density: ConsoleDensity;
  /** Collapse consecutive duplicate logs with a repeat count badge. @default true */
  groupRepeated: boolean;
  /** Wrap long log lines instead of horizontal scroll. @default true */
  wordWrap: boolean;
  /** Persist logs in `sessionStorage` across reloads. @default false */
  preserveLogs: boolean;
  /** Show interactive JS command input bar (opt-in for CSP safety). @default false */
  enableCommandLine: boolean;
  /** Case-insensitive object key names whose values are redacted. */
  redactKeys: string[];
}

/** Options passed to the console interceptor. */
export interface ConsoleInterceptorOptions {
  /** Maximum entries retained in the replay buffer. @default 2000 */
  bufferLimit?: number;
  /** Capture `window` error events. @default true */
  captureGlobalErrors?: boolean;
  /** Capture `unhandledrejection` promise events. @default true */
  captureRejections?: boolean;
  /** Subset of console methods to intercept. Defaults to all supported methods. */
  captureMethods?: ConsoleMethodName[];
  /** Case-insensitive key names to redact in logged objects. */
  redactKeys?: string[];
  /** Persist captured entries in `sessionStorage`. @default false */
  preserveLogs?: boolean;
  /** Storage key used when `preserveLogs` is true. @default "cdw-preserved-logs" */
  storageKey?: string;
  /** Re-install wrappers if third-party scripts overwrite `console.*`. @default true */
  watchIntegrity?: boolean;
  /** Transform or drop an entry before emitting. Return `null` or `false` to skip. */
  beforeCapture?: (entry: ConsoleEntry) => ConsoleEntry | null | false;
  /** Callback fired for every newly captured entry. */
  onLog?: (entry: ConsoleEntry) => void;
  /** Callback fired when logs are cleared. */
  onClear?: () => void;
}

/** Props for the main {@link ConsoleDebugWrapper} component. */
export interface ConsoleDebugWrapperProps {
  /** Application content. Always rendered regardless of `enabled`. */
  children: ReactNode;
  /**
   * Explicitly enable or disable the debug console.
   * When omitted, automatically activates on `localhost`, `127.0.0.1`, `::1`, and `*.local`.
   */
  enabled?: boolean;
  /** Initial console settings. Users can change them at runtime in Settings. */
  defaultConfig?: Partial<ConsoleConfig>;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Callback fired when open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Custom title displayed in the console header. @default "Console" */
  title?: string;
  /** Base z-index for the floating launcher and panel overlay. @default 9990 */
  zIndex?: number;
  /** Hotkey to toggle the console panel. @default "`" */
  hotkey?: string;
  /** Enable global keyboard shortcuts. @default true */
  shortcutsEnabled?: boolean;
  /** Hide the floating corner launcher button (useful when triggered via hotkey or custom UI). @default false */
  hideTrigger?: boolean;
  /** Allow drag-resizing in `dock-bottom` and `dock-right` modes. @default true */
  resizable?: boolean;
  /** Forward interceptor hooks & options. */
  interceptorOptions?: Omit<ConsoleInterceptorOptions, "redactKeys" | "preserveLogs" | "onLog" | "onClear">;
  /** Callback fired when a new log is captured. */
  onLog?: (entry: ConsoleEntry) => void;
  /** Callback fired when logs are cleared. */
  onClear?: () => void;
  /** Additional CSS class on the launcher / overlay root. */
  className?: string;
}

/** Props for the standalone embeddable {@link DebugConsolePanel} component. */
export interface DebugConsolePanelProps {
  /** Captured log entries to display. */
  logs: ConsoleEntry[];
  /** Current panel configuration. */
  config: ConsoleConfig;
  /** Callback fired when any configuration field changes. */
  onConfigChange: (patch: Partial<ConsoleConfig>) => void;
  /** Callback fired when user clicks Clear. */
  onClearLogs: () => void;
  /** Optional custom title in the header. @default "Console" */
  title?: string;
  /** Whether log capture is currently paused. */
  paused?: boolean;
  /** Toggle pause/resume capture. */
  onTogglePause?: () => void;
  /** Close action (shown when rendered inside an overlay). */
  onClose?: () => void;
  /** Render embedded inside a page card/frame (removes overlay shadow). @default false */
  embedded?: boolean;
  /** Override frameless style for docked edges. @default false */
  frameless?: boolean;
  /** Show panel mode switcher controls (popover / dock / fullscreen). @default true */
  showModeSwitcher?: boolean;
  /** Optional callback invoked when user runs an expression in the command bar. */
  onExecuteCommand?: (expression: string) => void;
  /** Additional CSS class on the outer container. */
  className?: string;
}

/** Props for {@link ConsoleErrorBoundary}. */
export interface ConsoleErrorBoundaryProps {
  /** Subtree guarded by the boundary. */
  children: ReactNode;
  /** Optional custom fallback render function or node. */
  fallback?:
    | ReactNode
    | ((params: { error: Error; resetError: () => void }) => ReactNode);
  /** Optional label attached to logged error entries. @default "ErrorBoundary" */
  boundaryName?: string;
  /** Callback fired when an error is caught. */
  onError?: (error: Error, componentStack: string) => void;
  /** Apply console dark or light theme to default recovery card. @default "light" */
  theme?: ConsoleTheme;
}

/** Return shape of {@link useConsoleLogs}. */
export interface UseConsoleLogsResult {
  logs: ConsoleEntry[];
  paused: boolean;
  errorCount: number;
  warnCount: number;
  counts: Record<"all" | ConsoleLevel, number>;
  clear: (clearBrowserConsole?: boolean) => void;
  pause: () => void;
  resume: () => void;
  togglePause: () => void;
  emit: (level: ConsoleLevel, args: unknown[], meta?: Partial<ConsoleEntry>) => void;
}

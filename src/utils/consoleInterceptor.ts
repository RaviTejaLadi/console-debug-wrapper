import type {
  ConsoleEntry,
  ConsoleInterceptorOptions,
  ConsoleLevel,
  ConsoleMethodName,
} from "../types";
import { isDebugRuntime } from "./isDebugRuntime";
import { redactArgs, toSafeJsonValue } from "./safeSerialize";

type Listener = (entry: ConsoleEntry) => void;
type ClearListener = () => void;
type PauseListener = (paused: boolean) => void;

const ALL_METHODS: ConsoleMethodName[] = [
  "log",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "table",
  "group",
  "groupCollapsed",
  "groupEnd",
  "dir",
  "dirxml",
  "assert",
  "count",
  "countReset",
  "time",
  "timeEnd",
  "timeLog",
  "clear",
];

function levelFor(method: string): ConsoleLevel {
  if (method === "error" || method === "assert") return "error";
  if (method === "warn") return "warn";
  if (method === "info") return "info";
  if (method === "debug" || method === "trace") return "debug";
  return "log";
}

function pageCallSite(stack?: string): string | undefined {
  if (!stack) return undefined;
  let fallback: string | undefined;
  for (const line of stack.split("\n")) {
    if (/consoleInterceptor|pageCallSite|ConsoleDebugWrapper|DebugConsolePanel/.test(line)) {
      continue;
    }
    const match = line.match(/([^/\\()\s]+):(\d+):\d+\)?$/);
    if (!match) continue;
    const rawFile = match[1];
    const file = rawFile.split("?")[0];
    if (file === "consoleInterceptor.ts" || file.startsWith("node:")) continue;
    const candidate = `${file}:${match[2]}`;
    if (/node_modules|react-dom|react_jsx|@vite|\.vite|deps\/|chunk-/i.test(line)) {
      if (!fallback) fallback = candidate;
      continue;
    }
    return candidate;
  }
  return fallback;
}

function nowMs(): number {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

export class ConsoleInterceptor {
  private listeners = new Set<Listener>();
  private clearListeners = new Set<ClearListener>();
  private pauseListeners = new Set<PauseListener>();
  private initialized = false;
  private paused = false;
  private insideOriginal = false;
  private original: Partial<Record<ConsoleMethodName, (...args: unknown[]) => unknown>> = {};
  private wrappers: Partial<Record<ConsoleMethodName, (...args: unknown[]) => unknown>> = {};
  private buffer: ConsoleEntry[] = [];
  private timers = new Map<string, number>();
  private counters = new Map<string, number>();
  private integrityTimer: number | undefined;
  private errorHandler: ((event: ErrorEvent) => void) | null = null;
  private rejectionHandler: ((event: PromiseRejectionEvent) => void) | null = null;
  private unloadHandler: (() => void) | null = null;
  private idCounter = 0;

  private options: Required<
    Pick<
      ConsoleInterceptorOptions,
      | "bufferLimit"
      | "captureGlobalErrors"
      | "captureRejections"
      | "captureMethods"
      | "redactKeys"
      | "preserveLogs"
      | "storageKey"
      | "watchIntegrity"
    >
  > &
    Pick<ConsoleInterceptorOptions, "beforeCapture" | "onLog" | "onClear">;

  constructor(initialOptions: ConsoleInterceptorOptions = {}) {
    this.options = {
      bufferLimit: initialOptions.bufferLimit ?? 2000,
      captureGlobalErrors: initialOptions.captureGlobalErrors ?? true,
      captureRejections: initialOptions.captureRejections ?? true,
      captureMethods: initialOptions.captureMethods ?? ALL_METHODS,
      redactKeys: initialOptions.redactKeys ?? [],
      preserveLogs: initialOptions.preserveLogs ?? false,
      storageKey: initialOptions.storageKey ?? "cdw-preserved-logs",
      watchIntegrity: initialOptions.watchIntegrity ?? true,
      beforeCapture: initialOptions.beforeCapture,
      onLog: initialOptions.onLog,
      onClear: initialOptions.onClear,
    };

    if (this.options.preserveLogs) {
      this.hydrateFromStorage();
    }
  }

  /** Update interceptor behavior at runtime. */
  configure(next: Partial<ConsoleInterceptorOptions>): void {
    const prevPreserve = this.options.preserveLogs;
    this.options = {
      ...this.options,
      ...next,
      captureMethods: next.captureMethods ?? this.options.captureMethods,
      redactKeys: next.redactKeys ?? this.options.redactKeys,
      bufferLimit: next.bufferLimit ?? this.options.bufferLimit,
      storageKey: next.storageKey ?? this.options.storageKey,
    };

    if (this.options.preserveLogs && !prevPreserve) {
      this.hydrateFromStorage();
      this.persistToStorage();
    } else if (!this.options.preserveLogs && prevPreserve) {
      this.clearStorage();
    }
  }

  /** Subscribe to new entries (replays current buffer). */
  subscribe(listener: Listener): () => void {
    this.ensureInitialized();
    this.listeners.add(listener);
    for (const entry of this.buffer) {
      try {
        listener(entry);
      } catch {
        // Never allow subscriber errors to break console calls.
      }
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Subscribe to clear events. */
  onClear(listener: ClearListener): () => void {
    this.clearListeners.add(listener);
    return () => {
      this.clearListeners.delete(listener);
    };
  }

  /** Subscribe to pause/resume changes. */
  onPauseChange(listener: PauseListener): () => void {
    this.pauseListeners.add(listener);
    return () => {
      this.pauseListeners.delete(listener);
    };
  }

  /** Returns a shallow snapshot of buffered entries. */
  getLogs(): ConsoleEntry[] {
    return [...this.buffer];
  }

  /** Returns whether capture is currently paused. */
  isPaused(): boolean {
    return this.paused;
  }

  /** Pause capturing new entries without clearing existing logs. */
  pause(): void {
    if (this.paused) return;
    this.paused = true;
    this.pauseListeners.forEach((listener) => {
      try {
        listener(true);
      } catch {
        // ignore
      }
    });
  }

  /** Resume capturing new entries. */
  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.pauseListeners.forEach((listener) => {
      try {
        listener(false);
      } catch {
        // ignore
      }
    });
  }

  /** Toggle pause/resume state. */
  togglePause(): boolean {
    if (this.paused) {
      this.resume();
    } else {
      this.pause();
    }
    return this.paused;
  }

  /** Clear captured logs (and optionally the browser DevTools console). */
  clearCaptured(clearBrowserConsole = true): void {
    this.buffer = [];
    this.timers.clear();
    this.counters.clear();
    this.clearStorage();
    this.clearListeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // ignore
      }
    });
    try {
      this.options.onClear?.();
    } catch {
      // ignore
    }
    if (clearBrowserConsole && this.original.clear) {
      try {
        this.original.clear.call(console);
      } catch {
        // ignore
      }
    }
  }

  /** Programmatically record a structured entry (respects pause/redaction/hooks). */
  emitCustom(
    level: ConsoleLevel,
    args: unknown[],
    meta: Partial<Omit<ConsoleEntry, "id" | "level" | "args">> = {}
  ): ConsoleEntry | null {
    if (this.paused) return null;
    const entry: ConsoleEntry = {
      id: this.generateId(),
      timestamp: meta.timestamp ?? new Date(),
      level,
      method: meta.method ?? level,
      args: redactArgs(args, this.options.redactKeys),
      stack: meta.stack,
      source: meta.source,
      durationMs: meta.durationMs,
      count: meta.count,
      tag: meta.tag,
    };
    return this.emit(entry);
  }

  /** Begin intercepting console methods and global error events. */
  ensureInitialized(): void {
    if (this.initialized) return;
    this.initialized = true;

    const consoleObj = console as unknown as Record<
      ConsoleMethodName,
      (...args: unknown[]) => unknown
    >;

    const wrapMethod = (method: ConsoleMethodName) => {
      const existing = consoleObj[method];
      if (!this.original[method]) {
        this.original[method] = typeof existing === "function" ? existing : undefined;
      }

      const callOriginalSafe = (args: unknown[]) => {
        const orig = this.original[method];
        if (!orig) return undefined;
        const wasInside = this.insideOriginal;
        this.insideOriginal = true;
        try {
          return orig.apply(console, args);
        } finally {
          this.insideOriginal = wasInside;
        }
      };

      const wrapper = (...args: unknown[]) => {
        if (this.insideOriginal) {
          return this.original[method]?.apply(console, args);
        }
        try {
          if (method === "clear") {
            this.clearCaptured(false);
            return callOriginalSafe(args);
          }

          if (!this.paused) {
            if (method === "assert") {
              if (args[0]) {
                return callOriginalSafe(args);
              }
              const stack = new Error().stack;
              this.emit({
                id: this.generateId(),
                timestamp: new Date(),
                level: "error",
                method: "assert",
                args: redactArgs(
                  args.length > 1 ? args.slice(1) : ["Assertion failed"],
                  this.options.redactKeys
                ),
                stack,
                source: pageCallSite(stack),
              });
              return callOriginalSafe(args);
            }

            if (method === "time") {
              const label = args[0] !== undefined ? String(args[0]) : "default";
              this.timers.set(label, nowMs());
              return callOriginalSafe(args);
            }

            if (method === "timeLog" || method === "timeEnd") {
              const label = args[0] !== undefined ? String(args[0]) : "default";
              const start = this.timers.get(label);
              const durationMs =
                start !== undefined ? Number((nowMs() - start).toFixed(2)) : undefined;
              if (method === "timeEnd") this.timers.delete(label);
              const stack = new Error().stack;
              const message =
                durationMs !== undefined
                  ? `${label}: ${durationMs} ms`
                  : `Timer '${label}' does not exist`;
              const extra = args.slice(1);
              this.emit({
                id: this.generateId(),
                timestamp: new Date(),
                level: durationMs !== undefined ? "info" : "warn",
                method,
                args: redactArgs([message, ...extra], this.options.redactKeys),
                durationMs,
                source: pageCallSite(stack),
              });
              return callOriginalSafe(args);
            }

            if (method === "count") {
              const label = args[0] !== undefined ? String(args[0]) : "default";
              const next = (this.counters.get(label) ?? 0) + 1;
              this.counters.set(label, next);
              const stack = new Error().stack;
              this.emit({
                id: this.generateId(),
                timestamp: new Date(),
                level: "info",
                method: "count",
                args: [`${label}: ${next}`],
                count: next,
                source: pageCallSite(stack),
              });
              return callOriginalSafe(args);
            }

            if (method === "countReset") {
              const label = args[0] !== undefined ? String(args[0]) : "default";
              this.counters.delete(label);
              const stack = new Error().stack;
              this.emit({
                id: this.generateId(),
                timestamp: new Date(),
                level: "info",
                method: "countReset",
                args: [`${label}: reset (0)`],
                count: 0,
                source: pageCallSite(stack),
              });
              return callOriginalSafe(args);
            }

            const stack = new Error().stack;
            this.emit({
              id: this.generateId(),
              timestamp: new Date(),
              level: levelFor(method),
              method,
              args: redactArgs(args, this.options.redactKeys),
              stack: method === "error" || method === "trace" ? stack : undefined,
              source: pageCallSite(stack),
            });
          }
        } catch {
          // Interceptor must never break host console logging.
        }
        return callOriginalSafe(args);
      };

      this.wrappers[method] = wrapper;
      consoleObj[method] = wrapper;
    };

    for (const method of this.options.captureMethods) {
      wrapMethod(method);
    }

    if (typeof window !== "undefined") {
      if (this.options.captureGlobalErrors) {
        this.errorHandler = (event: ErrorEvent) => {
          if (this.paused) return;
          const file = event.filename ? event.filename.split("/").pop() : undefined;
          this.emit({
            id: this.generateId(),
            timestamp: new Date(),
            level: "error",
            method: "window.onerror",
            args: redactArgs([event.error ?? event.message], this.options.redactKeys),
            stack: event.error?.stack,
            source: file ? `${file}:${event.lineno}` : undefined,
          });
        };
        window.addEventListener("error", this.errorHandler);
      }

      if (this.options.captureRejections) {
        this.rejectionHandler = (event: PromiseRejectionEvent) => {
          if (this.paused) return;
          const reason = event.reason;
          const stack = reason instanceof Error ? reason.stack : undefined;
          this.emit({
            id: this.generateId(),
            timestamp: new Date(),
            level: "error",
            method: "unhandledrejection",
            args: redactArgs([reason], this.options.redactKeys),
            stack,
            source: pageCallSite(stack),
          });
        };
        window.addEventListener("unhandledrejection", this.rejectionHandler);
      }

      if (this.options.watchIntegrity) {
        this.integrityTimer = window.setInterval(() => {
          for (const method of this.options.captureMethods) {
            if (consoleObj[method] !== this.wrappers[method]) {
              try {
                wrapMethod(method);
              } catch {
                // ignore
              }
            }
          }
        }, 1500);
      }

      this.unloadHandler = () => {
        if (this.integrityTimer !== undefined) {
          clearInterval(this.integrityTimer);
          this.integrityTimer = undefined;
        }
      };
      window.addEventListener("beforeunload", this.unloadHandler);
    }
  }

  /** Restore original console methods and remove global event listeners. */
  destroy(): void {
    if (!this.initialized) return;
    this.initialized = false;

    const consoleObj = console as unknown as Record<
      ConsoleMethodName,
      (...args: unknown[]) => unknown
    >;

    for (const method of ALL_METHODS) {
      const orig = this.original[method];
      if (orig && consoleObj[method] === this.wrappers[method]) {
        consoleObj[method] = orig;
      }
    }
    this.wrappers = {};

    if (typeof window !== "undefined") {
      if (this.errorHandler) {
        window.removeEventListener("error", this.errorHandler);
        this.errorHandler = null;
      }
      if (this.rejectionHandler) {
        window.removeEventListener("unhandledrejection", this.rejectionHandler);
        this.rejectionHandler = null;
      }
      if (this.unloadHandler) {
        window.removeEventListener("beforeunload", this.unloadHandler);
        this.unloadHandler = null;
      }
      if (this.integrityTimer !== undefined) {
        clearInterval(this.integrityTimer);
        this.integrityTimer = undefined;
      }
    }
  }

  /** Call the original unpatched console method directly (bypasses interception). */
  callOriginal(method: ConsoleMethodName, ...args: unknown[]): void {
    const fn =
      this.original[method] ??
      (console as unknown as Record<ConsoleMethodName, (...a: unknown[]) => unknown>)[method];
    try {
      fn?.apply(console, args);
    } catch {
      // ignore
    }
  }

  private emit(rawEntry: ConsoleEntry): ConsoleEntry | null {
    let entry: ConsoleEntry | null = rawEntry;
    if (this.options.beforeCapture) {
      try {
        const transformed = this.options.beforeCapture(rawEntry);
        if (!transformed) return null;
        entry = transformed;
      } catch {
        entry = rawEntry;
      }
    }

    this.buffer.push(entry);
    if (this.buffer.length > this.options.bufferLimit) {
      this.buffer = this.buffer.slice(-this.options.bufferLimit);
    }

    if (this.options.preserveLogs) {
      this.persistToStorage();
    }

    this.listeners.forEach((listener) => {
      try {
        listener(entry!);
      } catch {
        // ignore
      }
    });

    try {
      this.options.onLog?.(entry);
    } catch {
      // ignore
    }

    return entry;
  }

  private hydrateFromStorage(): void {
    if (typeof window === "undefined") return;
    try {
      const raw = window.sessionStorage.getItem(this.options.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const restored: ConsoleEntry[] = parsed.map((item) => ({
        ...item,
        timestamp: new Date(item.timestamp),
        persisted: true,
      }));
      this.buffer = [...restored, ...this.buffer].slice(-this.options.bufferLimit);
    } catch {
      // ignore storage errors
    }
  }

  private persistToStorage(): void {
    if (typeof window === "undefined") return;
    try {
      const compact = this.buffer.slice(-300).map((entry) => ({
        id: entry.id,
        timestamp: entry.timestamp.toISOString(),
        level: entry.level,
        method: entry.method,
        source: entry.source,
        durationMs: entry.durationMs,
        count: entry.count,
        tag: entry.tag,
        stack: entry.stack,
        args: entry.args.map((arg) => toSafeJsonValue(arg, { maxDepth: 4, maxArrayLength: 40 })),
      }));
      window.sessionStorage.setItem(this.options.storageKey, JSON.stringify(compact));
    } catch {
      // Ignore quota exceeded errors
    }
  }

  private clearStorage(): void {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(this.options.storageKey);
    } catch {
      // ignore
    }
  }

  private generateId(): string {
    try {
      const uuid = globalThis.crypto?.randomUUID?.();
      if (uuid) return uuid;
    } catch {
      // fallback
    }
    this.idCounter = (this.idCounter + 1) % 1_000_000_000;
    return `${Date.now()}-${this.idCounter}`;
  }
}

/** Create an isolated console interceptor instance (useful for testing or scoped consoles). */
export function createConsoleInterceptor(
  options?: ConsoleInterceptorOptions
): ConsoleInterceptor {
  return new ConsoleInterceptor(options);
}

/** Default singleton console interceptor. */
export const consoleInterceptor = new ConsoleInterceptor();

// Capture logs fired before React mounts when running on a local dev hostname.
if (isDebugRuntime()) {
  consoleInterceptor.ensureInitialized();
}

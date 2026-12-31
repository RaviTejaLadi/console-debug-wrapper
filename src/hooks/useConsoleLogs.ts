import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ConsoleEntry,
  ConsoleLevel,
  UseConsoleLogsResult,
} from "../types";
import {
  ConsoleInterceptor,
  consoleInterceptor as defaultInterceptor,
} from "../utils/consoleInterceptor";

export interface UseConsoleLogsOptions {
  /** Maximum number of logs held in React state. @default 1000 */
  maxLogs?: number;
  /** Whether to attach error stacks automatically when missing. @default true */
  showStackTrace?: boolean;
  /** Toggle subscription active state. @default true */
  active?: boolean;
  /** Provide a custom interceptor instance instead of the singleton. */
  interceptor?: ConsoleInterceptor;
  /** Optional callback fired for each new entry. */
  onLog?: (entry: ConsoleEntry) => void;
  /** Optional callback fired when logs clear. */
  onClear?: () => void;
}

/**
 * Subscribe to captured console entries, counts, pause state, and clear helpers.
 */
export function useConsoleLogs(
  options: UseConsoleLogsOptions = {}
): UseConsoleLogsResult {
  const {
    maxLogs = 1000,
    showStackTrace = true,
    active = true,
    interceptor = defaultInterceptor,
    onLog,
    onClear,
  } = options;

  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [paused, setPaused] = useState<boolean>(() => interceptor.isPaused());
  const seenIdsRef = useRef<Set<string>>(new Set());
  const maxLogsRef = useRef(maxLogs);
  const showStackRef = useRef(showStackTrace);
  const onLogRef = useRef(onLog);
  const onClearRef = useRef(onClear);

  useEffect(() => {
    maxLogsRef.current = maxLogs;
    showStackRef.current = showStackTrace;
    onLogRef.current = onLog;
    onClearRef.current = onClear;
  }, [maxLogs, showStackTrace, onLog, onClear]);

  useEffect(() => {
    if (!active) return;

    const seen = seenIdsRef.current;

    const unsubClear = interceptor.onClear(() => {
      seen.clear();
      setLogs([]);
      onClearRef.current?.();
    });

    const unsubPause = interceptor.onPauseChange((nextPaused) => {
      setPaused(nextPaused);
    });

    const unsubLog = interceptor.subscribe((entry) => {
      if (seen.has(entry.id)) return;
      seen.add(entry.id);

      const enhanced: ConsoleEntry = {
        ...entry,
        stack:
          entry.level === "error" && showStackRef.current
            ? entry.stack ?? new Error().stack
            : entry.stack,
      };

      setLogs((prev) => {
        const next = [...prev, enhanced];
        if (next.length > maxLogsRef.current) {
          return next.slice(-maxLogsRef.current);
        }
        return next;
      });
      onLogRef.current?.(enhanced);
    });

    return () => {
      unsubLog();
      unsubClear();
      unsubPause();
    };
  }, [active, interceptor]);

  const counts = useMemo(() => {
    const result: Record<"all" | ConsoleLevel, number> = {
      all: logs.length,
      log: 0,
      info: 0,
      warn: 0,
      error: 0,
      debug: 0,
    };
    for (const entry of logs) {
      result[entry.level] += 1;
    }
    return result;
  }, [logs]);

  const clear = useCallback(
    (clearBrowserConsole = true) => {
      interceptor.clearCaptured(clearBrowserConsole);
    },
    [interceptor]
  );

  const pause = useCallback(() => interceptor.pause(), [interceptor]);
  const resume = useCallback(() => interceptor.resume(), [interceptor]);
  const togglePause = useCallback(() => {
    interceptor.togglePause();
  }, [interceptor]);

  const emit = useCallback(
    (level: ConsoleLevel, args: unknown[], meta?: Partial<ConsoleEntry>) => {
      interceptor.emitCustom(level, args, meta);
    },
    [interceptor]
  );

  return {
    logs,
    paused,
    errorCount: counts.error,
    warnCount: counts.warn,
    counts,
    clear,
    pause,
    resume,
    togglePause,
    emit,
  };
}

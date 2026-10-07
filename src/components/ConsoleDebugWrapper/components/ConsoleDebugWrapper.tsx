import React, { useState, useEffect, useRef, memo } from "react";
import { Terminal } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { consoleInterceptor } from "../utils/consoleInterceptor";
import DebugConsolePanel from "./DebugConsolePanel";
import KeyboardShortcuts from "./KeyboardShortcuts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ConsoleEntry } from "../types/console-entry";
import type { ConsoleConfig } from "../types/console-config";
import { cn } from "@/lib/utils";
import {
  consoleThemeClass,
  readStoredTheme,
  storeTheme,
} from "../utils/consoleTheme";
import { isDebugRuntime } from "../utils/isDebugRuntime";
import "../console-theme.css";

export interface ConsoleDebugWrapperProps {
  children: React.ReactNode;
  /**
   * Show the debug console.
   * When omitted, the console is shown on localhost and hidden on public hosts.
   */
  enabled?: boolean;
  /** Initial console settings. The in-panel controls can still change them later. */
  defaultConfig?: Partial<ConsoleConfig>;
}

const ConsoleDebugWrapper: React.FC<ConsoleDebugWrapperProps> = ({
  children,
  enabled,
  defaultConfig,
}) => {
  const active = enabled ?? isDebugRuntime();
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [config, setConfig] = useState<ConsoleConfig>(() => ({
    maxLogs: defaultConfig?.maxLogs ?? 1000,
    autoScroll: defaultConfig?.autoScroll ?? true,
    showTimestamp: defaultConfig?.showTimestamp ?? true,
    showStackTrace: defaultConfig?.showStackTrace ?? true,
    theme: defaultConfig?.theme ?? readStoredTheme(),
  }));
  const showStackTraceRef = useRef<boolean>(true);
  const maxLogsRef = useRef<number>(1000);
  const seenIdsRef = useRef<Set<string>>(new Set());

  // Keep refs in sync with current config
  useEffect(() => {
    showStackTraceRef.current = config.showStackTrace;
    maxLogsRef.current = config.maxLogs;
  }, [config.showStackTrace, config.maxLogs]);

  // Subscribe to global console interceptor (once)
  useEffect(() => {
    if (!active) return;

    const unsubscribe = consoleInterceptor.subscribe((entry) => {
      // Skip duplicates by id (handles buffer replay and re-subscribes)
      if (seenIdsRef.current.has(entry.id)) return;
      seenIdsRef.current.add(entry.id);
      const enhancedEntry: ConsoleEntry = {
        ...entry,
        stack:
          entry.level === "error" && showStackTraceRef.current
            ? entry.stack ?? new Error().stack
            : undefined,
      } as ConsoleEntry;

      setLogs((prev) => {
        const newLogs = [...prev, enhancedEntry];
        if (newLogs.length > maxLogsRef.current) {
          return newLogs.slice(-maxLogsRef.current);
        }
        return newLogs;
      });
    });

    return () => {
      unsubscribe();
    };
  }, [active]);

  // Clear all logs
  const clearLogs = () => {
    setLogs([]);
    seenIdsRef.current.clear();
  };

  // Handle config changes
  const handleConfigChange = (newConfig: Partial<ConsoleConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...newConfig };
      if (newConfig.theme) storeTheme(next.theme);
      return next;
    });
  };

  // Handle copy all logs
  const handleCopyAllLogs = () => {
    const allLogsText = logs
      .map((entry) => {
        const timestamp = config.showTimestamp
          ? `[${entry.timestamp.toLocaleTimeString()}] `
          : "";
        return `${timestamp}${entry.level.toUpperCase()}: ${JSON.stringify(
          entry.args,
          null,
          2
        )}`;
      })
      .join("\n");
    navigator.clipboard.writeText(allLogsText);
  };

  // Handle export logs
  const handleExportLogs = () => {
    const dataStr = JSON.stringify(logs, null, 2);
    const dataUri =
      "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
    const exportFileDefaultName = `console-logs-${
      new Date().toISOString().split("T")[0]
    }.json`;

    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();
  };

  if (!active) {
    return <>{children}</>;
  }

  return (
    <div className="relative">
      {/* Keyboard Shortcuts */}
      <KeyboardShortcuts
        onToggleConsole={() => setIsOpen(!isOpen)}
        onClearLogs={clearLogs}
        onCopyAllLogs={handleCopyAllLogs}
        onExportLogs={handleExportLogs}
        isConsoleOpen={isOpen}
      />

      {/* Main content */}
      {children}

      {/* Debug Console Floating Button */}
      <div className={cn("fixed bottom-4 right-4 z-50", consoleThemeClass(config.theme))}>
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              className="cdw-trigger h-11 rounded-full px-4 transition-transform hover:-translate-y-0.5"
              size="lg"
              title="Open Console (Press ` to toggle)"
            >
              <div className="flex items-center gap-2">
                <Terminal className="size-4" />
                <span className="font-medium tracking-tight">Console</span>
                {logs.length > 0 && (
                  <Badge
                    className={cn(
                      "ml-0.5 h-5 min-w-5 border-0 px-1.5 font-mono text-[11px]",
                      logs.some((entry) => entry.level === "error")
                        ? "cdw-count-error"
                        : "cdw-count"
                    )}
                  >
                    {logs.length}
                  </Badge>
                )}
              </div>
            </Button>
          </PopoverTrigger>

          <PopoverContent
            className={cn(
              consoleThemeClass(config.theme),
              "h-[85vh] w-[85vw] max-w-6xl border-0 bg-transparent p-0 shadow-none"
            )}
            side="top"
            sideOffset={10}
            align="end"
          >
            <DebugConsolePanel
              logs={logs}
              config={config}
              onConfigChange={handleConfigChange}
              onClearLogs={clearLogs}
              isCollapsed={isCollapsed}
              onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
};

export default memo(ConsoleDebugWrapper);

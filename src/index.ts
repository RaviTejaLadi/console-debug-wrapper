"use client";

import "./styles.css";

export { default as ConsoleDebugWrapper } from "./components/ConsoleDebugWrapper";
export { default as DebugConsolePanel } from "./components/DebugConsolePanel";
export { default as ConsoleErrorBoundary } from "./components/ConsoleErrorBoundary";

export { useConsoleLogs } from "./hooks/useConsoleLogs";
export type { UseConsoleLogsOptions } from "./hooks/useConsoleLogs";
export { useConsoleConfig } from "./hooks/useConsoleConfig";

export {
  ConsoleInterceptor,
  consoleInterceptor,
  createConsoleInterceptor,
} from "./utils/consoleInterceptor";
export { isDebugRuntime } from "./utils/isDebugRuntime";
export { DEFAULT_CONFIG, DEFAULT_REDACT_KEYS } from "./utils/theme";
export {
  formatLogEntry,
  formatLogsAsCsv,
  formatLogsAsJson,
  formatLogsAsText,
  serializeLogs,
  downloadLogs,
  copyText,
} from "./utils/formatLogText";
export {
  toSafeJsonValue,
  safeJsonStringify,
  redactArgs,
} from "./utils/safeSerialize";
export { formatConsoleArgs } from "./utils/formatConsoleArgs";
export type { FormattedArgPart } from "./utils/formatConsoleArgs";
export { extractTableData } from "./utils/tableData";
export { processConsoleEntries } from "./utils/processEntries";

export type {
  ConsoleConfig,
  ConsoleDebugWrapperProps,
  ConsoleDensity,
  ConsoleEntry,
  ConsoleErrorBoundaryProps,
  ConsoleInterceptorOptions,
  ConsoleLevel,
  ConsoleMethodName,
  ConsolePanelMode,
  ConsolePosition,
  ConsoleTheme,
  DebugConsolePanelProps,
  ExportFormat,
  ProcessedConsoleEntry,
  TimestampFormat,
  UseConsoleLogsResult,
} from "./types";

import type { ConsoleEntry, ExportFormat, TimestampFormat } from "../types";
import { formatConsoleArgs } from "./formatConsoleArgs";
import { safeJsonStringify, toSafeJsonValue } from "./safeSerialize";

export function formatTimestamp(
  timestamp: Date,
  format: TimestampFormat,
  previousTimestamp?: Date
): string {
  if (format === "off") return "";
  if (format === "iso") return timestamp.toISOString();
  if (format === "relative") {
    if (!previousTimestamp) return "+0ms";
    const diff = timestamp.getTime() - previousTimestamp.getTime();
    if (diff < 1000) return `+${diff}ms`;
    if (diff < 60_000) return `+${(diff / 1000).toFixed(2)}s`;
    return `+${(diff / 60_000).toFixed(1)}m`;
  }
  return timestamp.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });
}

function formatArgForText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return String(value);
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  if (value instanceof Error) {
    return value.stack || `${value.name}: ${value.message}`;
  }
  return safeJsonStringify(value, 2);
}

export function formatLogEntry(
  entry: ConsoleEntry,
  showTimestamp = true,
  timestampFormat: TimestampFormat = "time"
): string {
  const time =
    showTimestamp && timestampFormat !== "off"
      ? `${formatTimestamp(entry.timestamp, timestampFormat)} `
      : "";
  const method = entry.method && entry.method !== "log" ? `${entry.method}() ` : "";
  const body = formatConsoleArgs(entry.args)
    .map((part) => (part.kind === "text" ? part.text : formatArgForText(part.value)))
    .join(" ");
  const source = entry.source ? ` (${entry.source})` : "";
  const stack = entry.stack ? `\n${entry.stack}` : "";
  return `${time}[${entry.level.toUpperCase()}] ${method}${body}${source}${stack}`.trim();
}

export function formatLogsAsJson(entries: ConsoleEntry[]): string {
  const safe = entries.map((entry) => ({
    id: entry.id,
    timestamp: entry.timestamp.toISOString(),
    level: entry.level,
    method: entry.method,
    source: entry.source,
    durationMs: entry.durationMs,
    count: entry.count,
    tag: entry.tag,
    args: entry.args.map((arg) => toSafeJsonValue(arg)),
    stack: entry.stack,
  }));
  return JSON.stringify(safe, null, 2);
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, " ");
  if (/[",]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function formatLogsAsCsv(entries: ConsoleEntry[]): string {
  const header = ["timestamp", "level", "method", "source", "message", "stack"].join(",");
  const rows = entries.map((entry) => {
    const message = formatConsoleArgs(entry.args)
      .map((part) => (part.kind === "text" ? part.text : formatArgForText(part.value)))
      .join(" ");
    return [
      entry.timestamp.toISOString(),
      entry.level,
      entry.method ?? "log",
      entry.source ?? "",
      message,
      entry.stack ?? "",
    ]
      .map((cell) => escapeCsvCell(String(cell)))
      .join(",");
  });
  return [header, ...rows].join("\n");
}

export function formatLogsAsText(entries: ConsoleEntry[], showTimestamp = true): string {
  return entries
    .map((entry) => formatLogEntry(entry, showTimestamp, "time"))
    .join("\n");
}

export function serializeLogs(entries: ConsoleEntry[], format: ExportFormat): {
  content: string;
  mimeType: string;
  extension: string;
} {
  if (format === "csv") {
    return {
      content: formatLogsAsCsv(entries),
      mimeType: "text/csv;charset=utf-8",
      extension: "csv",
    };
  }
  if (format === "text") {
    return {
      content: formatLogsAsText(entries),
      mimeType: "text/plain;charset=utf-8",
      extension: "txt",
    };
  }
  return {
    content: formatLogsAsJson(entries),
    mimeType: "application/json;charset=utf-8",
    extension: "json",
  };
}

export function downloadLogs(entries: ConsoleEntry[], format: ExportFormat): void {
  if (typeof document === "undefined" || typeof URL === "undefined") return;
  const { content, mimeType, extension } = serializeLogs(entries, format);
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `console-logs-${stamp}.${extension}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

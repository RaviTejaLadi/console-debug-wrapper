import React, { memo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Copy,
  Folder,
  FolderOpen,
  Info,
  Pin,
  Terminal,
} from "lucide-react";
import { Badge } from "kalki-ui/badge";
import { Button, ButtonIcon, ButtonText } from "kalki-ui/button";
import { CopyButton } from "kalki-ui/copy-button";
import { Tag, TagText } from "kalki-ui/tag";
import { Tooltip } from "kalki-ui/tooltip";
import { JsonViewer } from "kalki-ui/json-viewer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "kalki-ui/table";
import { Highlighter } from "kalki-ui/highlighter";
import { Box } from "kalki-ui/box";
import { Text } from "kalki-ui/text";
import type {
  ConsoleDensity,
  ProcessedConsoleEntry,
  TimestampFormat,
} from "../types";
import { formatLogEntry, formatTimestamp } from "../utils/formatLogText";
import { formatConsoleArgs } from "../utils/formatConsoleArgs";
import { toSafeJsonValue } from "../utils/safeSerialize";
import { extractTableData } from "../utils/tableData";
import { LEVEL_BADGE_VARIANT, LEVEL_LABELS } from "../utils/theme";

export interface LogEntryRowProps {
  item: ProcessedConsoleEntry;
  previousTimestamp?: Date;
  density: ConsoleDensity;
  showTimestamp: boolean;
  timestampFormat: TimestampFormat;
  showSource: boolean;
  showStackTrace: boolean;
  wordWrap: boolean;
  searchTerm: string;
  isRegex: boolean;
  isPinned: boolean;
  onTogglePin: (id: string) => void;
  isGroupCollapsed: boolean;
  onToggleGroup?: (groupId: string) => void;
}

function renderLevelIcon(level: string, isGroupStart: boolean, isGroupCollapsed: boolean) {
  if (isGroupStart) {
    return isGroupCollapsed ? (
      <Folder size={13} className="cdw-icon-info" aria-hidden="true" />
    ) : (
      <FolderOpen size={13} className="cdw-icon-info" aria-hidden="true" />
    );
  }
  switch (level) {
    case "error":
      return <AlertCircle size={13} className="cdw-icon-error" aria-hidden="true" />;
    case "warn":
      return <AlertTriangle size={13} className="cdw-icon-warn" aria-hidden="true" />;
    case "info":
      return <Info size={13} className="cdw-icon-info" aria-hidden="true" />;
    case "debug":
      return <Terminal size={13} className="cdw-icon-debug" aria-hidden="true" />;
    default:
      return <CircleDot size={12} className="cdw-icon-log" aria-hidden="true" />;
  }
}

function renderHighlightedText(text: string, searchTerm: string, isRegex: boolean) {
  if (!searchTerm || isRegex) {
    return text;
  }
  return (
    <Highlighter
      highlightText={[searchTerm]}
      colorsList={["#facc15"]}
      variant="solid"
      emphasis="semibold"
    >
      {text}
    </Highlighter>
  );
}

function renderCompactValue(val: unknown): string {
  if (val === null) return "null";
  if (val === undefined) return "undefined";
  if (typeof val === "string") return val;
  if (typeof val === "object") {
    try {
      return JSON.stringify(toSafeJsonValue(val, { maxDepth: 2 }));
    } catch {
      return String(val);
    }
  }
  return String(val);
}

function isInlinePrimitive(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "boolean" ||
    typeof value === "symbol" ||
    typeof value === "function" ||
    value instanceof Date ||
    value instanceof RegExp
  );
}

const LogArgValue: React.FC<{
  value: unknown;
  isFirstArg: boolean;
  searchTerm: string;
  isRegex: boolean;
}> = ({ value, isFirstArg, searchTerm, isRegex }) => {
  const [expanded, setExpanded] = useState(true);

  if (value === null) return <span className="cdw-syn-null">null</span>;
  if (value === undefined) return <span className="cdw-syn-null">undefined</span>;

  if (typeof value === "string") {
    return (
      <span className={isFirstArg ? "cdw-row-msg" : "cdw-syn-string"}>
        {isFirstArg
          ? renderHighlightedText(value, searchTerm, isRegex)
          : <>&ldquo;{renderHighlightedText(value, searchTerm, isRegex)}&rdquo;</>}
      </span>
    );
  }

  if (typeof value === "number" || typeof value === "bigint") {
    return (
      <span className="cdw-syn-number">
        {typeof value === "bigint" ? `${value.toString()}n` : String(value)}
      </span>
    );
  }

  if (typeof value === "boolean") {
    return <span className="cdw-syn-keyword">{String(value)}</span>;
  }

  if (typeof value === "function") {
    const fn = value as { name?: string };
    return <span className="cdw-syn-fn">[Function: {fn.name || "anonymous"}]</span>;
  }

  if (typeof value === "symbol") {
    return <span className="cdw-syn-keyword">{value.toString()}</span>;
  }

  if (value instanceof Date) {
    return <span className="cdw-syn-date">Date({value.toISOString()})</span>;
  }

  if (value instanceof RegExp) {
    return <span className="cdw-syn-string">{value.toString()}</span>;
  }

  if (value instanceof Error) {
    return (
      <Box className="cdw-syn-error">
        {value.name}: {value.message}
      </Box>
    );
  }

  if (typeof value === "object") {
    const safe = toSafeJsonValue(value, { maxDepth: 5, maxArrayLength: 60 });
    const isCollection = safe !== null && typeof safe === "object";
    if (!isCollection) {
      return <span>{String(safe)}</span>;
    }

    const keys = Object.keys(safe as Record<string, unknown>);
    const summary = Array.isArray(safe)
      ? `Array(${safe.length})`
      : `{ ${keys.slice(0, 4).join(", ")}${keys.length > 4 ? ", …" : ""} }`;

    return (
      <Box style={{ display: "flex", flexDirection: "column", gap: "0.25rem", maxWidth: "100%" }}>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setExpanded((prev) => !prev)}
          style={{
            width: "fit-content",
            height: "22px",
            paddingInline: "0.35rem",
            fontFamily: "var(--cdw-font-mono)",
            fontSize: "11.5px",
            color: "var(--cdw-text-secondary)",
          }}
          aria-expanded={expanded}
        >
          <ButtonIcon>
            {expanded ? (
              <ChevronDown size={12} aria-hidden="true" />
            ) : (
              <ChevronRight size={12} aria-hidden="true" />
            )}
          </ButtonIcon>
          <ButtonText>{summary}</ButtonText>
        </Button>
        {expanded && (
          <Box className="cdw-json-box">
            <JsonViewer data={safe as object} indentation={2} />
          </Box>
        )}
      </Box>
    );
  }

  return <span>{String(value)}</span>;
};

const LogEntryRow: React.FC<LogEntryRowProps> = ({
  item,
  previousTimestamp,
  density,
  showTimestamp,
  timestampFormat,
  showSource,
  showStackTrace,
  wordWrap,
  searchTerm,
  isRegex,
  isPinned,
  onTogglePin,
  isGroupCollapsed,
  onToggleGroup,
}) => {
  const { entry, repeatCount, groupDepth, isGroupStart, groupId } = item;
  const [stackOpen, setStackOpen] = useState(false);

  const hasStack = Boolean(entry.stack && showStackTrace);
  const tableData =
    entry.method === "table" ? extractTableData(entry.args[0], entry.args[1]) : null;
  const copyValue = formatLogEntry(entry, showTimestamp, timestampFormat);
  const formattedTime =
    showTimestamp && timestampFormat !== "off"
      ? formatTimestamp(entry.timestamp, timestampFormat, previousTimestamp)
      : "";

  const formattedParts = React.useMemo(
    () => (tableData ? [] : formatConsoleArgs(entry.args)),
    [tableData, entry.args]
  );

  const allInline =
    formattedParts.length > 0 &&
    formattedParts.every((part) => part.kind === "text" || isInlinePrimitive(part.value));

  const rowIndent =
    groupDepth > 0
      ? { paddingLeft: `calc(0.7rem + ${Math.min(groupDepth, 6) * 0.95}rem)` }
      : undefined;

  return (
    <Box
      className={`cdw-row${isGroupStart ? " cdw-row-group" : ""}`}
      data-level={entry.level}
      data-density={density}
      data-pinned={isPinned}
      style={rowIndent}
      role="listitem"
    >
      <Box className="cdw-row-icon">
        {isGroupStart && groupId && onToggleGroup ? (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onToggleGroup(groupId)}
            className="cdw-row-action"
            aria-label={isGroupCollapsed ? "Expand group" : "Collapse group"}
            aria-expanded={!isGroupCollapsed}
            style={{ opacity: 1, width: "18px", height: "18px", minWidth: "18px", minHeight: "18px" }}
          >
            <ButtonIcon>
              {isGroupCollapsed ? (
                <ChevronRight size={13} aria-hidden="true" />
              ) : (
                <ChevronDown size={13} aria-hidden="true" />
              )}
            </ButtonIcon>
          </Button>
        ) : (
          renderLevelIcon(entry.level, isGroupStart, isGroupCollapsed)
        )}
      </Box>

      <Box className="cdw-row-main">
        <Box className="cdw-row-meta">
          <Badge
            variant={LEVEL_BADGE_VARIANT[entry.level]}
            size="sm"
            className="cdw-level-badge"
          >
            {LEVEL_LABELS[entry.level]}
          </Badge>

          {repeatCount > 1 && (
            <Badge
              variant={
                entry.level === "error"
                  ? "danger"
                  : entry.level === "warn"
                  ? "warning"
                  : "primary"
              }
              size="sm"
              pill
              className="cdw-repeat-badge"
              aria-label={`Repeated ${repeatCount} times`}
            >
              ×{repeatCount}
            </Badge>
          )}

          {formattedTime && (
            <span className="cdw-row-time" title={entry.timestamp.toISOString()}>
              {formattedTime}
            </span>
          )}

          {entry.method && entry.method !== "log" && entry.method !== entry.level && (
            <Tag size="sm" variant="secondary">
              <TagText>{entry.method}()</TagText>
            </Tag>
          )}

          {entry.tag && (
            <Tag size="sm" variant="primary">
              <TagText>{entry.tag}</TagText>
            </Tag>
          )}

          {entry.persisted && (
            <Badge variant="outline" size="sm" pill className="cdw-repeat-badge">
              saved
            </Badge>
          )}

          <Box className="cdw-row-meta-right">
            {showSource && entry.source && (
              <span className="cdw-row-source" title={entry.source}>
                {entry.source}
              </span>
            )}

            <Tooltip label={isPinned ? "Unpin log" : "Pin log"} position="top-end">
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onTogglePin(entry.id)}
                className="cdw-row-action"
                aria-label={isPinned ? "Unpin log" : "Pin log"}
                aria-pressed={isPinned}
              >
                <ButtonIcon>
                  <Pin size={12} aria-hidden="true" />
                </ButtonIcon>
              </Button>
            </Tooltip>

            <CopyButton value={copyValue}>
              {({ copied, copy }) => (
                <Tooltip label={copied ? "Copied!" : "Copy log"} position="top-end">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={copy}
                    className="cdw-row-action"
                    aria-label={copied ? "Copied log" : "Copy log"}
                  >
                    <ButtonIcon>
                      {copied ? (
                        <Check size={12} style={{ color: "var(--success)" }} aria-hidden="true" />
                      ) : (
                        <Copy size={12} aria-hidden="true" />
                      )}
                    </ButtonIcon>
                  </Button>
                </Tooltip>
              )}
            </CopyButton>
          </Box>
        </Box>

        <Box className="cdw-row-args" data-wrap={wordWrap}>
          {tableData ? (
            <Box
              className="cdw-table-scroll"
              role="region"
              aria-label="Console table output"
              tabIndex={0}
            >
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell isHeader>(index)</TableCell>
                    {tableData.columns.map((col) => (
                      <TableCell key={col} isHeader>
                        {col}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tableData.rows.map((row) => (
                    <TableRow key={row.index}>
                      <TableCell style={{ fontWeight: 600 }}>{row.index}</TableCell>
                      {tableData.columns.map((col) => (
                        <TableCell key={col}>
                          {renderCompactValue(row.values[col])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          ) : formattedParts.length === 0 ? (
            <Text size="xs" variant="secondary" style={{ fontStyle: "italic" }}>
              (empty)
            </Text>
          ) : allInline ? (
            <Box className="cdw-row-args-inline">
              {formattedParts.map((part, index) =>
                part.kind === "text" ? (
                  <span key={index} className="cdw-row-msg">
                    {renderHighlightedText(part.text, searchTerm, isRegex)}
                  </span>
                ) : (
                  <LogArgValue
                    key={index}
                    value={part.value}
                    isFirstArg={index === 0}
                    searchTerm={searchTerm}
                    isRegex={isRegex}
                  />
                )
              )}
            </Box>
          ) : (
            formattedParts.map((part, index) =>
              part.kind === "text" ? (
                <span key={index} className="cdw-row-msg">
                  {renderHighlightedText(part.text, searchTerm, isRegex)}
                </span>
              ) : (
                <LogArgValue
                  key={index}
                  value={part.value}
                  isFirstArg={index === 0}
                  searchTerm={searchTerm}
                  isRegex={isRegex}
                />
              )
            )
          )}
        </Box>

        {hasStack && (
          <Box style={{ marginTop: "0.15rem" }}>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setStackOpen((prev) => !prev)}
              aria-expanded={stackOpen}
              style={{
                height: "22px",
                paddingInline: "0.35rem",
                fontSize: "11px",
                color: "var(--cdw-text-muted)",
              }}
            >
              <ButtonIcon>
                {stackOpen ? (
                  <ChevronDown size={12} aria-hidden="true" />
                ) : (
                  <ChevronRight size={12} aria-hidden="true" />
                )}
              </ButtonIcon>
              <ButtonText>{stackOpen ? "Hide stack trace" : "Stack trace"}</ButtonText>
            </Button>
            {stackOpen && (
              <Box className="cdw-stack-card">
                <Box className="cdw-stack-head">
                  <span>Call stack</span>
                  <CopyButton value={entry.stack ?? ""}>
                    {({ copied, copy }) => (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={copy}
                        style={{ height: "20px", fontSize: "10.5px", paddingInline: "0.4rem" }}
                      >
                        <ButtonIcon>
                          {copied ? (
                            <Check size={11} aria-hidden="true" />
                          ) : (
                            <Copy size={11} aria-hidden="true" />
                          )}
                        </ButtonIcon>
                        <ButtonText>{copied ? "Copied" : "Copy stack"}</ButtonText>
                      </Button>
                    )}
                  </CopyButton>
                </Box>
                <pre className="cdw-stack-pre">{entry.stack}</pre>
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default memo(LogEntryRow);

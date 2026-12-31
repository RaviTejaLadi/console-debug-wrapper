import React, { useCallback, useMemo, useRef, useState } from "react";
import { Box } from "kalki-ui/box";
import { Text } from "kalki-ui/text";
import type { ConsoleLevel, DebugConsolePanelProps } from "../types";
import { processConsoleEntries } from "../utils/processEntries";
import { stringifyArgForSearch } from "../utils/safeSerialize";
import { consoleThemeClass } from "../utils/theme";
import DebugConsoleHeader from "./DebugConsoleHeader";
import LogsContainer from "./LogsContainer";
import CommandBar from "./CommandBar";
import SettingsDrawer from "./SettingsDrawer";
import ShortcutsModal from "./ShortcutsModal";
import ExportModal from "./ExportModal";

const DebugConsolePanel: React.FC<DebugConsolePanelProps> = ({
  logs,
  config,
  onConfigChange,
  onClearLogs,
  title = "Console",
  paused = false,
  onTogglePause,
  onClose,
  embedded = false,
  frameless = false,
  showModeSwitcher = true,
  onExecuteCommand,
  className,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeLevel, setActiveLevel] = useState<"all" | ConsoleLevel>("all");
  const [activeMethod, setActiveMethod] = useState("all");
  const [isRegex, setIsRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => new Set());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const counts = useMemo(() => {
    const out: Record<"all" | ConsoleLevel, number> = {
      all: logs.length,
      log: 0,
      info: 0,
      warn: 0,
      error: 0,
      debug: 0,
    };
    for (const entry of logs) {
      out[entry.level] += 1;
    }
    return out;
  }, [logs]);

  const availableMethods = useMemo(() => {
    const set = new Set<string>();
    for (const entry of logs) {
      if (entry.method) set.add(entry.method);
    }
    return Array.from(set).sort();
  }, [logs]);

  const { regex, regexError } = useMemo(() => {
    if (!isRegex || !searchTerm) {
      return { regex: null as RegExp | null, regexError: null as string | null };
    }
    try {
      return {
        regex: new RegExp(searchTerm, caseSensitive ? "" : "i"),
        regexError: null,
      };
    } catch (error) {
      return {
        regex: null,
        regexError:
          error instanceof Error ? `Invalid regex: ${error.message}` : "Invalid regex",
      };
    }
  }, [isRegex, searchTerm, caseSensitive]);

  const filteredLogs = useMemo(() => {
    const needle = caseSensitive ? searchTerm : searchTerm.toLowerCase();

    return logs.filter((entry) => {
      if (pinnedOnly && !pinnedIds.has(entry.id)) return false;
      if (activeLevel !== "all" && entry.level !== activeLevel) return false;
      if (activeMethod !== "all" && entry.method !== activeMethod) return false;
      if (!searchTerm) return true;

      const haystack = [
        entry.level,
        entry.method ?? "",
        entry.source ?? "",
        entry.tag ?? "",
        ...entry.args.map(stringifyArgForSearch),
      ].join(" ");

      if (regex) return regex.test(haystack);
      if (isRegex && regexError) return true;
      const normalized = caseSensitive ? haystack : haystack.toLowerCase();
      return normalized.includes(needle);
    });
  }, [logs, pinnedOnly, pinnedIds, activeLevel, activeMethod, searchTerm, caseSensitive, regex, isRegex, regexError]);

  const processedEntries = useMemo(
    () => processConsoleEntries(filteredLogs, { groupRepeated: config.groupRepeated }),
    [filteredLogs, config.groupRepeated]
  );

  const togglePin = useCallback((id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setSearchTerm("");
    setActiveLevel("all");
    setActiveMethod("all");
    setPinnedOnly(false);
    setIsRegex(false);
  }, []);

  const hasActiveFilters =
    Boolean(searchTerm) || activeLevel !== "all" || activeMethod !== "all" || pinnedOnly;

  const handleExecuteCommand = useCallback(
    (expression: string) => {
      if (onExecuteCommand) {
        onExecuteCommand(expression);
        return;
      }
      console.log(`> ${expression}`);
      try {
        // Explicit opt-in REPL evaluation (only rendered when enableCommandLine is true)
        const fn = new Function(`"use strict"; return (${expression});`);
        const result = fn();
        console.info("←", result);
      } catch (exprError) {
        try {
          const stmtFn = new Function(`"use strict"; ${expression}`);
          const result = stmtFn();
          if (result !== undefined) {
            console.info("←", result);
          }
        } catch (err) {
          console.error(err ?? exprError);
        }
      }
    },
    [onExecuteCommand]
  );

  return (
    <Box
      className={consoleThemeClass(config.theme, className)}
      style={{ height: "100%", width: "100%", minHeight: 0, minWidth: 0 }}
    >
      <Box
        className="cdw-shell"
        data-mode={config.panelMode}
        data-embedded={embedded}
        data-frameless={frameless}
        role="region"
        aria-label={`${title} developer console`}
      >
        <DebugConsoleHeader
          title={title}
          config={config}
          onConfigChange={onConfigChange}
          totalLogs={logs.length}
          visibleLogs={filteredLogs.length}
          counts={counts}
          activeLevel={activeLevel}
          onLevelChange={setActiveLevel}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          searchInputRef={searchInputRef}
          isRegex={isRegex}
          onToggleRegex={() => setIsRegex((prev) => !prev)}
          caseSensitive={caseSensitive}
          onToggleCaseSensitive={() => setCaseSensitive((prev) => !prev)}
          pinnedOnly={pinnedOnly}
          onTogglePinnedOnly={() => setPinnedOnly((prev) => !prev)}
          pinnedCount={pinnedIds.size}
          regexError={regexError}
          availableMethods={availableMethods}
          activeMethod={activeMethod}
          onMethodChange={setActiveMethod}
          paused={paused}
          onTogglePause={onTogglePause}
          onClearLogs={onClearLogs}
          onOpenExport={() => setExportOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onClose={onClose}
          showModeSwitcher={showModeSwitcher}
        />

        <LogsContainer
          items={processedEntries}
          density={config.density}
          showTimestamp={config.showTimestamp}
          timestampFormat={config.timestampFormat}
          showSource={config.showSource}
          showStackTrace={config.showStackTrace}
          wordWrap={config.wordWrap}
          autoScroll={config.autoScroll}
          searchTerm={searchTerm}
          isRegex={isRegex}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
          pinnedIds={pinnedIds}
          onTogglePin={togglePin}
        />

        {config.enableCommandLine && (
          <CommandBar
            onExecute={handleExecuteCommand}
            onClear={onClearLogs}
            onOpenExport={() => setExportOpen(true)}
            onOpenHelp={() => setHelpOpen(true)}
          />
        )}

        <Box className="cdw-status-bar">
          <Box className="cdw-status-group">
            <span className="cdw-status-pill">
              <span className="cdw-status-dot" data-paused={paused} aria-hidden="true" />
              <span>{paused ? "Paused" : "Live"}</span>
            </span>
            <Text size="xs" variant="secondary">
              {filteredLogs.length === logs.length
                ? `${logs.length} ${logs.length === 1 ? "entry" : "entries"}`
                : `${filteredLogs.length} / ${logs.length} shown`}
            </Text>
          </Box>
          <Box className="cdw-status-group">
            <Text size="xs" variant="secondary">
              Max {config.maxLogs.toLocaleString()}
            </Text>
            {config.redactKeys.length > 0 && (
              <Text size="xs" variant="secondary">
                {config.redactKeys.length} keys redacted
              </Text>
            )}
          </Box>
        </Box>
      </Box>

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={config}
        onConfigChange={onConfigChange}
        showLayoutControls={!embedded}
      />

      <ShortcutsModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        theme={config.theme}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        entries={filteredLogs}
        totalCount={logs.length}
        theme={config.theme}
      />
    </Box>
  );
};

export default DebugConsolePanel;

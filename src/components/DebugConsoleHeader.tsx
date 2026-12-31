import React from "react";
import {
  Download,
  HelpCircle,
  Maximize2,
  Minimize2,
  Moon,
  PanelBottom,
  PanelRight,
  Pause,
  Pin,
  Play,
  Regex,
  Search,
  Settings,
  Sun,
  Terminal,
  Trash2,
  WrapText,
  X,
} from "lucide-react";
import { Button, ButtonIcon, ButtonText } from "kalki-ui/button";
import { Badge } from "kalki-ui/badge";
import { Input } from "kalki-ui/input";
import { Select } from "kalki-ui/select";
import { Toggle } from "kalki-ui/toggle";
import { Tooltip } from "kalki-ui/tooltip";
import { ThemeIcon } from "kalki-ui/theme-icon";
import { Box } from "kalki-ui/box";
import { Text } from "kalki-ui/text";
import type { ConsoleConfig, ConsoleLevel, ConsolePanelMode } from "../types";
import { CONSOLE_LEVELS } from "../utils/theme";

export interface DebugConsoleHeaderProps {
  title: string;
  config: ConsoleConfig;
  onConfigChange: (patch: Partial<ConsoleConfig>) => void;
  totalLogs: number;
  visibleLogs: number;
  counts: Record<"all" | ConsoleLevel, number>;
  activeLevel: "all" | ConsoleLevel;
  onLevelChange: (level: "all" | ConsoleLevel) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  isRegex: boolean;
  onToggleRegex: () => void;
  caseSensitive: boolean;
  onToggleCaseSensitive: () => void;
  pinnedOnly: boolean;
  onTogglePinnedOnly: () => void;
  pinnedCount: number;
  regexError: string | null;
  availableMethods: string[];
  activeMethod: string;
  onMethodChange: (method: string) => void;
  paused: boolean;
  onTogglePause?: () => void;
  onClearLogs: () => void;
  onOpenExport: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
  onClose?: () => void;
  showModeSwitcher?: boolean;
}

const MODE_META: Array<{
  mode: ConsolePanelMode;
  label: string;
  icon: typeof Minimize2;
}> = [
  { mode: "popover", label: "Floating popover", icon: Minimize2 },
  { mode: "dock-bottom", label: "Dock bottom", icon: PanelBottom },
  { mode: "dock-right", label: "Dock right", icon: PanelRight },
  { mode: "fullscreen", label: "Fullscreen", icon: Maximize2 },
];

const LEVEL_NAMES: Record<ConsoleLevel, string> = {
  log: "Log",
  info: "Info",
  warn: "Warn",
  error: "Error",
  debug: "Debug",
};

const DebugConsoleHeader: React.FC<DebugConsoleHeaderProps> = ({
  title,
  config,
  onConfigChange,
  totalLogs,
  visibleLogs,
  counts,
  activeLevel,
  onLevelChange,
  searchTerm,
  onSearchChange,
  searchInputRef,
  isRegex,
  onToggleRegex,
  caseSensitive,
  onToggleCaseSensitive,
  pinnedOnly,
  onTogglePinnedOnly,
  pinnedCount,
  regexError,
  availableMethods,
  activeMethod,
  onMethodChange,
  paused,
  onTogglePause,
  onClearLogs,
  onOpenExport,
  onOpenHelp,
  onOpenSettings,
  onClose,
  showModeSwitcher = true,
}) => {
  const allSelected = activeLevel === "all" && !pinnedOnly;

  return (
    <Box className="cdw-header" role="toolbar" aria-label="Developer console controls">
      {/* Row 1: Brand & grouped actions */}
      <Box className="cdw-header-top">
        <Box className="cdw-brand">
          <ThemeIcon variant="filled" color="primary" size="xs" radius="sm">
            <Terminal aria-hidden="true" />
          </ThemeIcon>
          <span className="cdw-brand-title">{title}</span>
          <Badge
            variant={counts.error > 0 ? "danger" : paused ? "warning" : "secondary"}
            size="sm"
            pill
            className="cdw-total-badge"
          >
            {paused ? "Paused" : totalLogs}
          </Badge>
        </Box>

        <Box className="cdw-actions">
          {onTogglePause && (
            <>
              <Tooltip label={paused ? "Resume capture" : "Pause capture"} position="bottom">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={onTogglePause}
                  className="cdw-icon-btn"
                  data-tone={paused ? "warning" : undefined}
                  aria-label={paused ? "Resume log capture" : "Pause log capture"}
                  aria-pressed={paused}
                >
                  <ButtonIcon>
                    {paused ? (
                      <Play size={13} aria-hidden="true" />
                    ) : (
                      <Pause size={13} aria-hidden="true" />
                    )}
                  </ButtonIcon>
                </Button>
              </Tooltip>
              <span className="cdw-toolbar-sep" aria-hidden="true" />
            </>
          )}

          <Tooltip label="Export visible logs" position="bottom">
            <Button
              variant="ghost"
              size="xs"
              disabled={visibleLogs === 0}
              onClick={onOpenExport}
              className="cdw-icon-btn"
              aria-label="Export visible logs"
            >
              <ButtonIcon>
                <Download size={13.5} aria-hidden="true" />
              </ButtonIcon>
            </Button>
          </Tooltip>

          <Tooltip label="Clear logs (Ctrl/Cmd + K)" position="bottom">
            <Button
              variant="ghost"
              size="xs"
              disabled={totalLogs === 0}
              onClick={onClearLogs}
              className="cdw-icon-btn"
              data-tone="danger"
              aria-label="Clear logs"
            >
              <ButtonIcon>
                <Trash2 size={13.5} aria-hidden="true" />
              </ButtonIcon>
            </Button>
          </Tooltip>

          <span className="cdw-toolbar-sep" aria-hidden="true" />

          <Tooltip
            label={config.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            position="bottom"
          >
            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                onConfigChange({ theme: config.theme === "dark" ? "light" : "dark" })
              }
              className="cdw-icon-btn"
              aria-label={
                config.theme === "dark"
                  ? "Switch console to light mode"
                  : "Switch console to dark mode"
              }
            >
              <ButtonIcon>
                {config.theme === "dark" ? (
                  <Sun size={13.5} aria-hidden="true" />
                ) : (
                  <Moon size={13.5} aria-hidden="true" />
                )}
              </ButtonIcon>
            </Button>
          </Tooltip>

          <Tooltip label="Keyboard shortcuts" position="bottom-end">
            <Button
              variant="ghost"
              size="xs"
              onClick={onOpenHelp}
              className="cdw-icon-btn"
              aria-label="Keyboard shortcuts"
            >
              <ButtonIcon>
                <HelpCircle size={13.5} aria-hidden="true" />
              </ButtonIcon>
            </Button>
          </Tooltip>

          <Tooltip label="Settings" position="bottom-end">
            <Button
              variant="ghost"
              size="xs"
              onClick={onOpenSettings}
              className="cdw-icon-btn"
              aria-label="Console settings"
            >
              <ButtonIcon>
                <Settings size={13.5} aria-hidden="true" />
              </ButtonIcon>
            </Button>
          </Tooltip>

          {showModeSwitcher && (
            <Box className="cdw-hide-narrow" style={{ display: "inline-flex", alignItems: "center" }}>
              <span className="cdw-toolbar-sep" aria-hidden="true" />
              <Box className="cdw-mode-group" role="group" aria-label="Panel layout mode">
                {MODE_META.map(({ mode, label, icon: Icon }) => {
                  const active = config.panelMode === mode;
                  return (
                    <Tooltip key={mode} label={label} position="bottom-end">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => onConfigChange({ panelMode: mode })}
                        className="cdw-icon-btn"
                        data-active={active}
                        aria-label={label}
                        aria-pressed={active}
                        style={{ width: "24px", height: "22px", minWidth: "24px", minHeight: "22px" }}
                      >
                        <ButtonIcon>
                          <Icon size={12.5} aria-hidden="true" />
                        </ButtonIcon>
                      </Button>
                    </Tooltip>
                  );
                })}
              </Box>
            </Box>
          )}

          {onClose && (
            <>
              <span className="cdw-toolbar-sep" aria-hidden="true" />
              <Tooltip label="Close console (Esc)" position="bottom-end">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={onClose}
                  className="cdw-icon-btn"
                  aria-label="Close console"
                >
                  <ButtonIcon>
                    <X size={14} aria-hidden="true" />
                  </ButtonIcon>
                </Button>
              </Tooltip>
            </>
          )}
        </Box>
      </Box>

      {/* Row 2: Unified 29px search + option rail */}
      <Box className="cdw-search-rail">
        <Box className="cdw-search-wrap">
          <Input
            ref={searchInputRef}
            size="sm"
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={isRegex ? "Regex filter…" : "Filter logs, objects, files…"}
            leftElement={<Search size={13} aria-hidden="true" />}
            clearable
            onClear={() => onSearchChange("")}
            invalid={Boolean(regexError)}
            aria-label="Filter logs"
          />
        </Box>

        <Tooltip label="Case sensitive" position="bottom">
          <Toggle
            size="sm"
            variant="outline"
            pressed={caseSensitive}
            onPressedChange={onToggleCaseSensitive}
            className="cdw-rail-toggle"
            aria-label="Case sensitive search"
          >
            Aa
          </Toggle>
        </Tooltip>

        <Tooltip label="Regular expression" position="bottom">
          <Toggle
            size="sm"
            variant="outline"
            pressed={isRegex}
            onPressedChange={onToggleRegex}
            className="cdw-rail-toggle"
            aria-label="Regex search"
          >
            <Regex size={13.5} aria-hidden="true" />
          </Toggle>
        </Tooltip>

        <Tooltip label="Toggle word wrap" position="bottom">
          <Toggle
            size="sm"
            variant="outline"
            pressed={config.wordWrap}
            onPressedChange={(next) => onConfigChange({ wordWrap: next })}
            className="cdw-rail-toggle"
            aria-label="Word wrap"
          >
            <WrapText size={13.5} aria-hidden="true" />
          </Toggle>
        </Tooltip>

        {availableMethods.length > 1 && (
          <Box className="cdw-method-select-wrap">
            <Select
              size="sm"
              value={activeMethod}
              onChange={(event) => onMethodChange(event.target.value)}
              className="cdw-method-select"
              aria-label="Filter by method"
              options={[
                { value: "all", label: "All methods" },
                ...availableMethods.map((m) => ({ value: m, label: `${m}()` })),
              ]}
            />
          </Box>
        )}
      </Box>

      {regexError && (
        <Box className="cdw-inline-error" role="alert">
          <Text size="xs">{regexError}</Text>
        </Box>
      )}

      {/* Row 3: Sleek DevTools severity filter pills with 6px dot + 16px count pill */}
      <Box className="cdw-filter-strip" role="group" aria-label="Filter by log level">
        <Button
          variant="ghost"
          size="xs"
          rounded
          className="cdw-filter-chip"
          data-level="all"
          data-selected={allSelected}
          aria-pressed={allSelected}
          onClick={() => {
            onLevelChange("all");
            if (pinnedOnly) onTogglePinnedOnly();
          }}
        >
          <ButtonText>All</ButtonText>
          <Badge variant="secondary" size="sm" pill className="cdw-chip-count">
            {counts.all}
          </Badge>
        </Button>

        {CONSOLE_LEVELS.map((level) => {
          const active = activeLevel === level;
          const count = counts[level];
          return (
            <Button
              key={level}
              variant="ghost"
              size="xs"
              rounded
              className="cdw-filter-chip"
              data-level={level}
              data-selected={active}
              data-nonzero={count > 0}
              aria-pressed={active}
              onClick={() => onLevelChange(active ? "all" : level)}
            >
              <span className="cdw-filter-dot" data-level={level} aria-hidden="true" />
              <ButtonText>{LEVEL_NAMES[level]}</ButtonText>
              <Badge variant="secondary" size="sm" pill className="cdw-chip-count">
                {count}
              </Badge>
            </Button>
          );
        })}

        {pinnedCount > 0 && (
          <Button
            variant="ghost"
            size="xs"
            rounded
            className="cdw-filter-chip"
            data-level="all"
            data-selected={pinnedOnly}
            aria-pressed={pinnedOnly}
            onClick={onTogglePinnedOnly}
          >
            <ButtonIcon>
              <Pin size={10.5} aria-hidden="true" />
            </ButtonIcon>
            <ButtonText>Pinned</ButtonText>
            <Badge variant="secondary" size="sm" pill className="cdw-chip-count">
              {pinnedCount}
            </Badge>
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default DebugConsoleHeader;

import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { Terminal, X } from "lucide-react";
import { Button, ButtonIcon } from "kalki-ui/button";
import { Indicator } from "kalki-ui/indicator";
import { Tooltip } from "kalki-ui/tooltip";
import { Box } from "kalki-ui/box";
import type { ConsoleDebugWrapperProps } from "../types";
import { consoleInterceptor } from "../utils/consoleInterceptor";
import { isDebugRuntime } from "../utils/isDebugRuntime";
import { consoleThemeClass } from "../utils/theme";
import { useConsoleConfig } from "../hooks/useConsoleConfig";
import { useConsoleLogs } from "../hooks/useConsoleLogs";
import DebugConsolePanel from "./DebugConsolePanel";
import KeyboardShortcuts from "./KeyboardShortcuts";
import ExportModal from "./ExportModal";

const ConsoleDebugWrapper: React.FC<ConsoleDebugWrapperProps> = ({
  children,
  enabled,
  defaultConfig,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  title = "Console",
  zIndex = 9990,
  hotkey = "`",
  shortcutsEnabled = true,
  hideTrigger = false,
  resizable = true,
  interceptorOptions,
  onLog,
  onClear,
  className,
}) => {
  const active = enabled ?? isDebugRuntime();
  const { config, updateConfig } = useConsoleConfig(defaultConfig);

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const isOpen = isControlled ? openProp : uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const [quickExportOpen, setQuickExportOpen] = useState(false);

  // Sync interceptor runtime options whenever config changes
  useEffect(() => {
    if (!active) return;
    consoleInterceptor.configure({
      ...interceptorOptions,
      bufferLimit: Math.max(config.maxLogs, 1000),
      redactKeys: config.redactKeys,
      preserveLogs: config.preserveLogs,
    });
  }, [active, config.maxLogs, config.redactKeys, config.preserveLogs, interceptorOptions]);

  const { logs, paused, errorCount, clear, togglePause } = useConsoleLogs({
    maxLogs: config.maxLogs,
    showStackTrace: config.showStackTrace,
    active,
    onLog,
    onClear,
  });

  // Resizable dock state
  const [dockHeight, setDockHeight] = useState(380);
  const [dockWidth, setDockWidth] = useState(540);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ pos: number; size: number } | null>(null);

  const startResize = (axis: "x" | "y") => (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pos: axis === "y" ? event.clientY : event.clientX,
      size: axis === "y" ? dockHeight : dockWidth,
    };
  };

  const handleResizeMove = (axis: "x" | "y") => (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    if (axis === "y") {
      const delta = dragStartRef.current.pos - event.clientY;
      const next = Math.min(window.innerHeight * 0.92, Math.max(220, dragStartRef.current.size + delta));
      setDockHeight(Math.round(next));
    } else {
      const delta = dragStartRef.current.pos - event.clientX;
      const next = Math.min(window.innerWidth * 0.95, Math.max(320, dragStartRef.current.size + delta));
      setDockWidth(Math.round(next));
    }
  };

  const endResize = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  if (!active) {
    return <>{children}</>;
  }

  const badgeLabel =
    logs.length > 99 ? "99+" : logs.length > 0 ? String(logs.length) : undefined;
  const overlayVars = {
    "--cdw-z": zIndex,
    "--cdw-dock-height": `${dockHeight}px`,
    "--cdw-dock-width": `${dockWidth}px`,
  } as React.CSSProperties;

  return (
    <>
      <KeyboardShortcuts
        enabled={shortcutsEnabled}
        hotkey={hotkey}
        isConsoleOpen={isOpen}
        onToggleConsole={() => setOpen(!isOpen)}
        onCloseConsole={() => setOpen(false)}
        onClearLogs={() => clear()}
        onExportLogs={() => setQuickExportOpen(true)}
        onTogglePause={togglePause}
      />

      {children}

      {isOpen && (
        <>
          <Box
            className="cdw-scrim"
            style={{ "--cdw-z": zIndex } as React.CSSProperties}
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <Box
            className={consoleThemeClass(config.theme, `cdw-overlay ${className ?? ""}`)}
            data-mode={config.panelMode}
            data-position={config.position}
            style={overlayVars}
          >
          {resizable && config.panelMode === "dock-bottom" && (
            <Box
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize console height"
              className="cdw-resize-handle"
              data-axis="y"
              data-dragging={isDragging}
              onPointerDown={startResize("y")}
              onPointerMove={handleResizeMove("y")}
              onPointerUp={endResize}
              onPointerCancel={endResize}
            />
          )}

          {resizable && config.panelMode === "dock-right" && (
            <Box
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize console width"
              className="cdw-resize-handle"
              data-axis="x"
              data-dragging={isDragging}
              onPointerDown={startResize("x")}
              onPointerMove={handleResizeMove("x")}
              onPointerUp={endResize}
              onPointerCancel={endResize}
            />
          )}

          <DebugConsolePanel
            logs={logs}
            config={config}
            onConfigChange={updateConfig}
            onClearLogs={() => clear()}
            title={title}
            paused={paused}
            onTogglePause={togglePause}
            onClose={() => setOpen(false)}
            frameless={config.panelMode !== "popover"}
          />
          </Box>
        </>
      )}

      {!hideTrigger && (
        <Box
          className={consoleThemeClass(config.theme, "cdw-fab-host")}
          data-position={config.position}
          data-open={isOpen}
          style={{ "--cdw-z": zIndex } as React.CSSProperties}
        >
          <Indicator
            label={badgeLabel}
            disabled={logs.length === 0 || isOpen}
            color={errorCount > 0 ? "danger" : "primary"}
            processing={errorCount > 0 && !isOpen}
            position="top-end"
            offset={2}
            size="md"
          >
            <Tooltip
              label={
                isOpen
                  ? "Close console"
                  : `Console · ${logs.length} ${logs.length === 1 ? "log" : "logs"} (${hotkey})`
              }
              position={config.position.startsWith("top") ? "bottom-end" : "top-end"}
            >
              <Button
                className="cdw-fab-btn"
                data-has-errors={errorCount > 0 && !isOpen}
                onClick={() => setOpen(!isOpen)}
                aria-label={
                  isOpen
                    ? "Close developer console"
                    : `Open developer console, ${logs.length} ${
                        logs.length === 1 ? "log" : "logs"
                      }${errorCount > 0 ? `, ${errorCount} errors` : ""}`
                }
                aria-expanded={isOpen}
              >
                <ButtonIcon>
                  {isOpen ? (
                    <X size={20} aria-hidden="true" />
                  ) : (
                    <Terminal size={20} aria-hidden="true" />
                  )}
                </ButtonIcon>
              </Button>
            </Tooltip>
          </Indicator>
        </Box>
      )}

      <ExportModal
        open={quickExportOpen}
        onClose={() => setQuickExportOpen(false)}
        entries={logs}
        totalCount={logs.length}
        theme={config.theme}
      />
    </>
  );
};

ConsoleDebugWrapper.displayName = "ConsoleDebugWrapper";

export default memo(ConsoleDebugWrapper);

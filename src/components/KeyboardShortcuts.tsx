import React, { useEffect } from "react";

export interface KeyboardShortcutsProps {
  onToggleConsole: () => void;
  onCloseConsole: () => void;
  onClearLogs: () => void;
  onExportLogs: () => void;
  onFocusSearch?: () => void;
  onTogglePause?: () => void;
  isConsoleOpen: boolean;
  hotkey?: string;
  enabled?: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"], [role="textbox"]'));
}

const KeyboardShortcuts: React.FC<KeyboardShortcutsProps> = ({
  onToggleConsole,
  onCloseConsole,
  onClearLogs,
  onExportLogs,
  onFocusSearch,
  onTogglePause,
  isConsoleOpen,
  hotkey = "`",
  enabled = true,
}) => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const editable = isEditableElement(event.target);

      // Toggle hotkey (default backtick)
      if (
        event.key === hotkey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey &&
        !editable
      ) {
        event.preventDefault();
        onToggleConsole();
        return;
      }

      if (!isConsoleOpen) return;

      // Let native dialogs (Settings Drawer, Shortcuts/Export Modals) handle Escape first
      if (event.key === "Escape") {
        if (document.querySelector("dialog[open]")) return;
        event.preventDefault();
        onCloseConsole();
        return;
      }

      if (editable) return;

      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "k" && !event.shiftKey) {
        event.preventDefault();
        onClearLogs();
        return;
      }

      if (mod && event.shiftKey && event.key.toLowerCase() === "e") {
        event.preventDefault();
        onExportLogs();
        return;
      }

      if (mod && event.key.toLowerCase() === "f" && onFocusSearch) {
        event.preventDefault();
        onFocusSearch();
        return;
      }

      if (mod && event.shiftKey && event.key.toLowerCase() === "p" && onTogglePause) {
        event.preventDefault();
        onTogglePause();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    enabled,
    hotkey,
    isConsoleOpen,
    onClearLogs,
    onCloseConsole,
    onExportLogs,
    onFocusSearch,
    onToggleConsole,
    onTogglePause,
  ]);

  return null;
};

export default KeyboardShortcuts;

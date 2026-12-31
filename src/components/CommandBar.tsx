import React, { useState } from "react";
import { CornerDownLeft } from "lucide-react";
import { Input } from "kalki-ui/input";
import { Button, ButtonIcon } from "kalki-ui/button";
import { Box } from "kalki-ui/box";

export interface CommandBarProps {
  onExecute: (expression: string) => void;
  onClear: () => void;
  onOpenExport: () => void;
  onOpenHelp: () => void;
}

const CommandBar: React.FC<CommandBarProps> = ({
  onExecute,
  onClear,
  onOpenExport,
  onOpenHelp,
}) => {
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
    setHistoryIndex(-1);
    setValue("");

    if (trimmed === ".clear" || trimmed === "clear()") {
      onClear();
      return;
    }
    if (trimmed === ".export") {
      onOpenExport();
      return;
    }
    if (trimmed === ".help") {
      onOpenHelp();
      return;
    }

    onExecute(trimmed);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
      return;
    }
    if (event.key === "ArrowUp" && history.length > 0) {
      event.preventDefault();
      const next = Math.min(history.length - 1, historyIndex + 1);
      setHistoryIndex(next);
      setValue(history[next] ?? "");
      return;
    }
    if (event.key === "ArrowDown" && historyIndex >= 0) {
      event.preventDefault();
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setValue(next >= 0 ? history[next] ?? "" : "");
    }
  };

  return (
    <Box className="cdw-repl" role="form" aria-label="Console command evaluator">
      <Box className="cdw-repl-shell">
        <span className="cdw-repl-prompt" aria-hidden="true">
          &gt;
        </span>
        <Box className="cdw-repl-input-wrap">
          <Input
            size="sm"
            variant="filled"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Evaluate JS… (.clear, .export, .help)"
            aria-label="JavaScript command input"
          />
        </Box>
        <Button
          variant="ghost"
          size="xs"
          disabled={!value.trim()}
          onClick={submit}
          aria-label="Run command"
          className="cdw-icon-btn"
        >
          <ButtonIcon>
            <CornerDownLeft size={13} aria-hidden="true" />
          </ButtonIcon>
        </Button>
      </Box>
    </Box>
  );
};

export default CommandBar;

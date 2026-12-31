import React from "react";
import { Keyboard, Info } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "kalki-ui/modal";
import { Button } from "kalki-ui/button";
import { Box } from "kalki-ui/box";
import { Text } from "kalki-ui/text";
import { Kbd } from "kalki-ui/kbd";
import { Group } from "kalki-ui/group";
import { ThemeIcon } from "kalki-ui/theme-icon";
import type { ConsoleTheme } from "../types";
import { consoleThemeClass } from "../utils/theme";

export interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
  theme: ConsoleTheme;
  hotkey?: string;
}

const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  open,
  onClose,
  theme,
  hotkey = "`",
}) => {
  const shortcuts = [
    { label: "Toggle console panel", keys: [hotkey], group: "General" },
    { label: "Close console / active dialog", keys: ["Esc"], group: "General" },
    { label: "Focus log search bar", keys: ["Ctrl / ⌘", "F"], group: "Navigation" },
    { label: "Clear captured logs", keys: ["Ctrl / ⌘", "K"], group: "Actions" },
    { label: "Open export dialog", keys: ["Ctrl / ⌘", "Shift", "E"], group: "Actions" },
    { label: "Pause / resume capture", keys: ["Ctrl / ⌘", "Shift", "P"], group: "Actions" },
    { label: "Browse command history (REPL)", keys: ["↑ / ↓"], group: "Command bar" },
  ];

  const groups = Array.from(new Set(shortcuts.map((s) => s.group)));

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      position="center"
      overLayColor="rgba(0, 0, 0, 0.5)"
      className={consoleThemeClass(theme, "cdw-console-dialog")}
    >
      <ModalHeader closeButton>
        <Group gap="sm" align="center" wrap="nowrap">
          <ThemeIcon variant="light" color="primary" size="sm" radius="md">
            <Keyboard aria-hidden="true" />
          </ThemeIcon>
          <ModalTitle>Keyboard shortcuts</ModalTitle>
        </Group>
      </ModalHeader>

      <ModalBody>
        <Box className="cdw-shortcuts-list">
          {groups.map((group) => (
            <Box key={group} style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              <Text
                size="xs"
                variant="secondary"
                style={{
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  marginTop: "0.35rem",
                }}
              >
                {group}
              </Text>
              {shortcuts
                .filter((item) => item.group === group)
                .map((item) => (
                  <Box key={item.label} className="cdw-shortcut-item">
                    <Text size="sm">{item.label}</Text>
                    <Group gap="xs" wrap="nowrap">
                      {item.keys.map((key) => (
                        <Kbd key={key} size="sm">
                          {key}
                        </Kbd>
                      ))}
                    </Group>
                  </Box>
                ))}
            </Box>
          ))}
        </Box>
      </ModalBody>

      <ModalFooter>
        <Group justify="between" align="center" style={{ width: "100%" }} gap="sm">
          <Group gap="xs" align="center" wrap="nowrap">
            <Info size={14} style={{ color: "var(--cdw-text-muted)", flexShrink: 0 }} aria-hidden="true" />
            <Text size="xs" variant="secondary">
              Shortcuts pause automatically while typing in inputs.
            </Text>
          </Group>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </Group>
      </ModalFooter>
    </Modal>
  );
};

export default ShortcutsModal;

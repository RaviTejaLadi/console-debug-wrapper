import React, { useMemo, useState } from "react";
import { Check, Copy, Download, FileCode, FileSpreadsheet, FileText } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "kalki-ui/modal";
import { Tabs, Tab } from "kalki-ui/tabs";
import { Button, ButtonIcon, ButtonText } from "kalki-ui/button";
import { CopyButton } from "kalki-ui/copy-button";
import { Badge } from "kalki-ui/badge";
import { Group } from "kalki-ui/group";
import { Box } from "kalki-ui/box";
import { Text } from "kalki-ui/text";
import { ThemeIcon } from "kalki-ui/theme-icon";
import type { ConsoleEntry, ConsoleTheme, ExportFormat } from "../types";
import { downloadLogs, serializeLogs } from "../utils/formatLogText";
import { consoleThemeClass } from "../utils/theme";

export interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  entries: ConsoleEntry[];
  totalCount: number;
  theme: ConsoleTheme;
}

const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  entries,
  totalCount,
  theme,
}) => {
  const [format, setFormat] = useState<ExportFormat>("json");

  const payload = useMemo(() => serializeLogs(entries, format), [entries, format]);
  const preview = useMemo(() => {
    const limit = 16_000;
    if (payload.content.length <= limit) return payload.content;
    return `${payload.content.slice(0, limit)}\n\n… truncated preview (${payload.content.length.toLocaleString()} chars total). Download or Copy includes everything.`;
  }, [payload.content]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      position="center"
      overLayColor="rgba(0, 0, 0, 0.5)"
      className={consoleThemeClass(theme, "cdw-console-dialog")}
    >
      <ModalHeader closeButton>
        <Group gap="sm" align="center" wrap="nowrap" style={{ minWidth: 0 }}>
          <ThemeIcon variant="light" color="primary" size="sm" radius="md">
            <Download aria-hidden="true" />
          </ThemeIcon>
          <ModalTitle style={{ whiteSpace: "nowrap" }}>Export logs</ModalTitle>
          <Badge variant="secondary" size="sm" pill className="cdw-total-badge">
            {entries.length} / {totalCount}
          </Badge>
        </Group>
      </ModalHeader>

      <ModalBody>
        <Box style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <Tabs
            active={format}
            onTabChange={(value) => setFormat(value as ExportFormat)}
            size="sm"
          >
            <Tab
              value="json"
              label="JSON"
              leftIcon={<FileCode size={13} aria-hidden="true" />}
            >
              <Box className="cdw-export-preview" role="region" aria-label="JSON export preview" tabIndex={0}>
                {preview || "[]"}
              </Box>
            </Tab>
            <Tab
              value="csv"
              label="CSV"
              leftIcon={<FileSpreadsheet size={13} aria-hidden="true" />}
            >
              <Box className="cdw-export-preview" role="region" aria-label="CSV export preview" tabIndex={0}>
                {preview}
              </Box>
            </Tab>
            <Tab
              value="text"
              label="Plain text"
              leftIcon={<FileText size={13} aria-hidden="true" />}
            >
              <Box className="cdw-export-preview" role="region" aria-label="Plain text export preview" tabIndex={0}>
                {preview || "(no logs)"}
              </Box>
            </Tab>
          </Tabs>
          <Text size="xs" variant="secondary">
            Output reflects your active search query, level filter, and pinned view.
          </Text>
        </Box>
      </ModalBody>

      <ModalFooter>
        <Group justify="end" gap="sm" wrap="wrap" style={{ width: "100%" }}>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <CopyButton value={payload.content} disabled={entries.length === 0}>
            {({ copied, copy }) => (
              <Button
                variant="outline"
                size="sm"
                onClick={copy}
                disabled={entries.length === 0}
              >
                <ButtonIcon>
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                </ButtonIcon>
                <ButtonText>{copied ? "Copied" : `Copy ${format.toUpperCase()}`}</ButtonText>
              </Button>
            )}
          </CopyButton>
          <Button
            variant="primary"
            size="sm"
            disabled={entries.length === 0}
            onClick={() => {
              downloadLogs(entries, format);
              onClose();
            }}
          >
            <ButtonIcon>
              <Download size={14} aria-hidden="true" />
            </ButtonIcon>
            <ButtonText>Download .{payload.extension}</ButtonText>
          </Button>
        </Group>
      </ModalFooter>
    </Modal>
  );
};

export default ExportModal;

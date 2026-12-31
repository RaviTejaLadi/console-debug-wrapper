import React, { useState } from "react";
import { RotateCcw, Settings, ShieldCheck } from "lucide-react";
import {
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerTitle,
} from "kalki-ui/drawer";
import { SegmentedControl } from "kalki-ui/segmented-control";
import { Switch } from "kalki-ui/switch";
import { Select } from "kalki-ui/select";
import { Input } from "kalki-ui/input";
import { Label } from "kalki-ui/label";
import { Divider } from "kalki-ui/divider";
import { Button, ButtonIcon, ButtonText } from "kalki-ui/button";
import { Group } from "kalki-ui/group";
import { Box } from "kalki-ui/box";
import { Text } from "kalki-ui/text";
import { ThemeIcon } from "kalki-ui/theme-icon";
import type {
  ConsoleConfig,
  ConsoleDensity,
  ConsolePanelMode,
  ConsolePosition,
  ConsoleTheme,
  TimestampFormat,
} from "../types";
import { DEFAULT_CONFIG, consoleThemeClass } from "../utils/theme";

export interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  config: ConsoleConfig;
  onConfigChange: (patch: Partial<ConsoleConfig>) => void;
  showLayoutControls?: boolean;
}

const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  config,
  onConfigChange,
  showLayoutControls = true,
}) => {
  const [redactDraft, setRedactDraft] = useState(config.redactKeys.join(", "));

  const applyRedactKeys = (raw: string) => {
    setRedactDraft(raw);
    const parsed = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    onConfigChange({ redactKeys: parsed });
  };

  return (
    <Drawer
      isOpen={open}
      onClose={onClose}
      position="right"
      width="min(24rem, calc(100vw - 1rem))"
      overLayColor="rgba(0, 0, 0, 0.5)"
      className={consoleThemeClass(config.theme, "cdw-console-dialog")}
    >
      <DrawerHeader closeButton>
        <Group gap="sm" align="center" wrap="nowrap">
          <ThemeIcon variant="light" color="primary" size="sm" radius="md">
            <Settings aria-hidden="true" />
          </ThemeIcon>
          <DrawerTitle>Console settings</DrawerTitle>
        </Group>
      </DrawerHeader>

      <DrawerBody>
        <Box style={{ display: "flex", flexDirection: "column", gap: "1rem", paddingBottom: "1rem" }}>
          {/* Appearance */}
          <Box className="cdw-setting-group">
            <Label>Theme (independent of host page)</Label>
            <SegmentedControl
              fullWidth
              size="sm"
              value={config.theme}
              onChange={(val) => onConfigChange({ theme: val as ConsoleTheme })}
              data={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </Box>

          <Box className="cdw-setting-group">
            <Label>Row density</Label>
            <SegmentedControl
              fullWidth
              size="sm"
              value={config.density}
              onChange={(val) => onConfigChange({ density: val as ConsoleDensity })}
              data={[
                { value: "comfortable", label: "Comfortable" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </Box>

          {showLayoutControls && (
            <>
              <Divider label="Layout" />
              <Box className="cdw-setting-group">
                <Label htmlFor="cdw-panel-mode">Panel mode</Label>
                <Select
                  id="cdw-panel-mode"
                  size="sm"
                  value={config.panelMode}
                  onChange={(event) =>
                    onConfigChange({
                      panelMode: event.target.value as ConsolePanelMode,
                    })
                  }
                  options={[
                    { value: "popover", label: "Floating popover" },
                    { value: "dock-bottom", label: "Docked bottom" },
                    { value: "dock-right", label: "Docked right" },
                    { value: "fullscreen", label: "Fullscreen" },
                  ]}
                />
              </Box>

              <Box className="cdw-setting-group">
                <Label htmlFor="cdw-fab-position">Launcher corner</Label>
                <Select
                  id="cdw-fab-position"
                  size="sm"
                  value={config.position}
                  onChange={(event) =>
                    onConfigChange({
                      position: event.target.value as ConsolePosition,
                    })
                  }
                  options={[
                    { value: "bottom-right", label: "Bottom right" },
                    { value: "bottom-left", label: "Bottom left" },
                    { value: "top-right", label: "Top right" },
                    { value: "top-left", label: "Top left" },
                  ]}
                />
              </Box>
            </>
          )}

          <Divider label="Display" />

          <Box className="cdw-setting-group">
            <Label htmlFor="cdw-ts-format">Timestamp format</Label>
            <Select
              id="cdw-ts-format"
              size="sm"
              value={config.showTimestamp ? config.timestampFormat : "off"}
              onChange={(event) => {
                const value = event.target.value as TimestampFormat;
                onConfigChange({
                  showTimestamp: value !== "off",
                  timestampFormat: value,
                });
              }}
              options={[
                { value: "time", label: "Clock (HH:MM:SS.mmm)" },
                { value: "relative", label: "Relative delta (+12ms)" },
                { value: "iso", label: "ISO 8601 UTC" },
                { value: "off", label: "Hidden" },
              ]}
            />
          </Box>

          <Box className="cdw-setting-group">
            <Label htmlFor="cdw-max-logs">Max retained logs</Label>
            <Select
              id="cdw-max-logs"
              size="sm"
              value={String(config.maxLogs)}
              onChange={(event) =>
                onConfigChange({ maxLogs: Number(event.target.value) })
              }
              options={[
                { value: "100", label: "100 logs" },
                { value: "250", label: "250 logs" },
                { value: "500", label: "500 logs" },
                { value: "1000", label: "1,000 logs" },
                { value: "2000", label: "2,000 logs" },
                { value: "5000", label: "5,000 logs" },
              ]}
            />
          </Box>

          <Switch
            size="sm"
            label="Auto-scroll"
            description="Keep newest log pinned in view"
            checked={config.autoScroll}
            onCheckedChange={(checked) => onConfigChange({ autoScroll: checked })}
          />

          <Switch
            size="sm"
            label="Show source file & line"
            description="Display call site badge when available"
            checked={config.showSource}
            onCheckedChange={(checked) => onConfigChange({ showSource: checked })}
          />

          <Switch
            size="sm"
            label="Show stack traces"
            description="Allow expanding stack traces on errors & traces"
            checked={config.showStackTrace}
            onCheckedChange={(checked) => onConfigChange({ showStackTrace: checked })}
          />

          <Switch
            size="sm"
            label="Group repeated logs"
            description="Collapse consecutive duplicates into ×N badges"
            checked={config.groupRepeated}
            onCheckedChange={(checked) => onConfigChange({ groupRepeated: checked })}
          />

          <Switch
            size="sm"
            label="Word wrap"
            description="Wrap long lines instead of horizontal scroll"
            checked={config.wordWrap}
            onCheckedChange={(checked) => onConfigChange({ wordWrap: checked })}
          />

          <Divider label="Power features" />

          <Switch
            size="sm"
            label="Preserve logs across reloads"
            description="Saves recent entries in sessionStorage"
            checked={config.preserveLogs}
            onCheckedChange={(checked) => onConfigChange({ preserveLogs: checked })}
          />

          <Switch
            size="sm"
            label="Command bar (REPL)"
            description="Evaluate JS expressions (opt-in; keep off under strict CSP)"
            checked={config.enableCommandLine}
            onCheckedChange={(checked) => onConfigChange({ enableCommandLine: checked })}
          />

          <Divider label="Security redaction" />

          <Box className="cdw-setting-group">
            <Group gap="xs" align="center">
              <ShieldCheck size={14} style={{ color: "var(--success)" }} aria-hidden="true" />
              <Label htmlFor="cdw-redact-keys">Redacted keys</Label>
            </Group>
            <Input
              id="cdw-redact-keys"
              size="sm"
              value={redactDraft}
              placeholder="password, token, apiKey, secret"
              onChange={(event) => applyRedactKeys(event.target.value)}
            />
            <Text size="xs" variant="secondary">
              Comma-separated object keys replaced with [REDACTED] on capture.
            </Text>
          </Box>

          <Divider />

          <Button
            variant="outline"
            size="sm"
            block
            onClick={() => {
              onConfigChange(DEFAULT_CONFIG);
              setRedactDraft(DEFAULT_CONFIG.redactKeys.join(", "));
            }}
          >
            <ButtonIcon>
              <RotateCcw size={13} aria-hidden="true" />
            </ButtonIcon>
            <ButtonText>Reset all settings</ButtonText>
          </Button>
        </Box>
      </DrawerBody>
    </Drawer>
  );
};

export default SettingsDrawer;

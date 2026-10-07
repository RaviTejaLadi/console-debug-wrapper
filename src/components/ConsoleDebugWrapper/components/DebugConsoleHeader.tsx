import React from 'react';
import { Bug, Settings, Download, Trash2, Copy, HelpCircle, ChevronUp, ChevronDown, Moon, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { ConsoleConfig } from '../types/console-config';
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { consoleThemeClass } from '../utils/consoleTheme';

interface DebugConsoleHeaderProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClearLogs: () => void;
  onCopyAllLogs: () => void;
  onExportLogs: () => void;
  onSettingsChange: (config: Partial<ConsoleConfig>) => void;
  onShowHelp: () => void;
  config: ConsoleConfig;
  totalLogs: number;
  filteredLogs: number;
}

const DebugConsoleHeader: React.FC<DebugConsoleHeaderProps> = ({
  isCollapsed,
  onToggleCollapse,
  onClearLogs,
  onCopyAllLogs,
  onExportLogs,
  onSettingsChange,
  onShowHelp,
  config,
  totalLogs,
  filteredLogs,
}) => {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
            <Bug className="size-3.5" />
          </span>
          <span className="text-sm font-semibold tracking-tight">Console</span>
          <Badge variant="secondary" className="h-5 px-1.5 font-mono text-[11px]">
            {filteredLogs}
          </Badge>
        </div>

        {totalLogs > 0 && filteredLogs !== totalLogs && (
          <span className="truncate text-xs text-muted-foreground">
            {filteredLogs} of {totalLogs}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCopyAllLogs}
          className="h-7 px-2 text-xs"
          disabled={filteredLogs === 0}
        >
          <Copy className="size-3.5" />
          Copy
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onExportLogs}
          className="h-7 px-2 text-xs"
          disabled={filteredLogs === 0}
        >
          <Download className="size-3.5" />
          Export
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onClearLogs}
          className="h-7 px-2 text-xs text-destructive hover:text-destructive"
          disabled={totalLogs === 0}
        >
          <Trash2 className="size-3.5" />
          Clear
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onSettingsChange({ theme: config.theme === "dark" ? "light" : "dark" })
          }
          className="h-7 px-2"
          title={config.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {config.theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onShowHelp}
          className="h-7 px-2"
          title="Show keyboard shortcuts"
        >
          <HelpCircle className="size-3.5" />
        </Button>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 px-2" title="Console settings">
              <Settings className="size-3.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className={cn(consoleThemeClass(config.theme), "w-72 p-4")}
            side="left"
            align="start"
          >
            <div className="space-y-3">
              <h4 className="text-sm font-semibold tracking-tight">Console settings</h4>
              <SettingsPanel config={config} onConfigChange={onSettingsChange} />
            </div>
          </PopoverContent>
        </Popover>

        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="h-7 px-2"
          title={isCollapsed ? "Expand console" : "Collapse console"}
        >
          {isCollapsed ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
        </Button>
      </div>
    </div>
  );
};



const SettingsPanel: React.FC<{
  config: ConsoleConfig;
  onConfigChange: (config: Partial<ConsoleConfig>) => void;
}> = ({ config, onConfigChange }) => {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-sm font-normal">Appearance</Label>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onConfigChange({ theme: "light" })}
            className={cn(
              "h-8 text-xs",
              config.theme === "light" && "cdw-theme-active"
            )}
          >
            <Sun className="size-3.5" />
            Light
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onConfigChange({ theme: "dark" })}
            className={cn(
              "h-8 text-xs",
              config.theme === "dark" && "cdw-theme-active"
            )}
          >
            <Moon className="size-3.5" />
            Dark
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="auto-scroll" className="text-sm font-normal">
          Auto-scroll
        </Label>
        <Switch
          id="auto-scroll"
          checked={config.autoScroll}
          onCheckedChange={(checked) => onConfigChange({ autoScroll: checked })}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="show-timestamps" className="text-sm font-normal">
          Show timestamps
        </Label>
        <Switch
          id="show-timestamps"
          checked={config.showTimestamp}
          onCheckedChange={(checked) => onConfigChange({ showTimestamp: checked })}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="show-stack-traces" className="text-sm font-normal">
          Show stack traces
        </Label>
        <Switch
          id="show-stack-traces"
          checked={config.showStackTrace}
          onCheckedChange={(checked) => onConfigChange({ showStackTrace: checked })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="max-logs" className="text-sm font-normal">
          Max logs
        </Label>
        <Select
          value={config.maxLogs.toString()}
          onValueChange={(value) => onConfigChange({ maxLogs: parseInt(value) })}
        >
          <SelectTrigger id="max-logs" className="w-full">
            <SelectValue placeholder="Select max logs" />
          </SelectTrigger>
          <SelectContent className={consoleThemeClass(config.theme)}>
            <SelectItem value="100">100</SelectItem>
            <SelectItem value="200">200</SelectItem>
            <SelectItem value="500">500</SelectItem>
            <SelectItem value="1000">1000</SelectItem>
            <SelectItem value="2000">2000</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default DebugConsoleHeader;

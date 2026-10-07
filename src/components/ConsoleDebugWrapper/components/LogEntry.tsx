import React, { useState } from 'react';
import { Copy, ChevronRight, ChevronDown, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ConsoleEntry } from '../types/console-entry';
import { getLogIcon } from '../utils/getLogIcon';
import EnhancedFormatArgs from './EnhancedFormatArgs';
import { logBadgeClass, logRowClass } from '../utils/consoleTheme';

interface LogEntryProps {
  entry: ConsoleEntry;
  showTimestamp: boolean;
  showStackTrace: boolean;
  onCopy: (entry: ConsoleEntry) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

const LogEntry: React.FC<LogEntryProps> = ({
  entry,
  showTimestamp,
  showStackTrace,
  onCopy,
  isExpanded = false,
  onToggleExpand,
}) => {
  const [isStackTraceExpanded, setIsStackTraceExpanded] = useState(false);
  const hasStackTrace = entry.stack && showStackTrace;

  const formatTimestamp = (timestamp: Date) => {
    return timestamp.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  return (
    <div className={`group ${logRowClass(entry.level)} transition-colors`}>
      <div className="flex items-start gap-2.5 px-3 py-2">
        <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
          {hasStackTrace && onToggleExpand ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleExpand}
              className="size-4 p-0 hover:bg-transparent"
            >
              {isExpanded ? (
                <ChevronDown className="size-3.5" />
              ) : (
                <ChevronRight className="size-3.5" />
              )}
            </Button>
          ) : (
            getLogIcon(entry.level)
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Badge
                variant="outline"
                className={`h-5 px-1.5 font-mono text-[10px] tracking-wide ${logBadgeClass(entry.level)}`}
              >
                {entry.level.toUpperCase()}
              </Badge>

              {showTimestamp && (
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {formatTimestamp(entry.timestamp)}
                </span>
              )}

              {entry.method && (
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  {entry.method}()
                </span>
              )}
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCopy(entry)}
              className="size-6 p-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
              title="Copy log"
            >
              <Copy className="size-3.5" />
            </Button>
          </div>

          <div className="font-mono text-foreground">
            <EnhancedFormatArgs args={entry.args} />
          </div>

          {hasStackTrace && isExpanded && (
            <div className="mt-2 border-t border-border/70 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsStackTraceExpanded(!isStackTraceExpanded)}
                className="mb-2 h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <AlertCircle className="size-3.5" />
                Stack trace
                {isStackTraceExpanded ? (
                  <ChevronDown className="size-3.5" />
                ) : (
                  <ChevronRight className="size-3.5" />
                )}
              </Button>

              {isStackTraceExpanded && (
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-border bg-muted/70 p-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
                  {entry.stack}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LogEntry;

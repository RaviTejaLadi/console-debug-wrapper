import React, { useRef, useEffect, useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bug, Terminal } from 'lucide-react';
import type { ConsoleEntry } from '../types/console-entry';
import LogEntry from './LogEntry';

interface LogsContainerProps {
  logs: ConsoleEntry[];
  showTimestamp: boolean;
  showStackTrace: boolean;
  autoScroll: boolean;
  onCopyLog: (entry: ConsoleEntry) => void;
  searchTerm: string;
  filter: string;
}

const LogsContainer: React.FC<LogsContainerProps> = ({
  logs,
  showTimestamp,
  showStackTrace,
  autoScroll,
  onCopyLog,
  searchTerm,
  filter,
}) => {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [expandedEntries, setExpandedEntries] = useState<Set<string>>(new Set());

  // Filter logs based on search term and filter
  const filteredLogs = logs.filter((log) => {
    const matchesFilter = filter === 'all' || log.level === filter;
    const matchesSearch = !searchTerm || 
      log.args.some(arg => 
        String(arg).toLowerCase().includes(searchTerm.toLowerCase())
      ) ||
      log.level.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  // Auto-scroll to bottom when new logs are added
  useEffect(() => {
    if (autoScroll && scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [logs, autoScroll]);

  const toggleExpanded = (entryId: string) => {
    setExpandedEntries(prev => {
      const newSet = new Set(prev);
      if (newSet.has(entryId)) {
        newSet.delete(entryId);
      } else {
        newSet.add(entryId);
      }
      return newSet;
    });
  };

  if (filteredLogs.length === 0) {
    return (
      <div className="flex h-full min-h-56 flex-col items-center justify-center gap-2 px-6 text-center text-muted-foreground">
        <div className="mb-1 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {searchTerm || filter !== 'all' ? (
            <Terminal className="size-5" />
          ) : (
            <Bug className="size-5" />
          )}
        </div>
        <p className="text-sm font-medium text-foreground">No console logs found</p>
        <p className="max-w-xs text-xs leading-relaxed">
          {searchTerm || filter !== 'all'
            ? 'Try adjusting your search or filter criteria'
            : 'Try console.log("Hello") in your code to see logs here'
          }
        </p>
      </div>
    );
  }

  return (
    <ScrollArea ref={scrollAreaRef} className="h-full w-full">
      <div>
        {filteredLogs.map((entry) => {
          const hasStackTrace = entry.stack && showStackTrace;
          const isExpanded = expandedEntries.has(entry.id);

          return (
            <LogEntry
              key={entry.id}
              entry={entry}
              showTimestamp={showTimestamp}
              showStackTrace={showStackTrace}
              onCopy={onCopyLog}
              isExpanded={isExpanded}
              onToggleExpand={hasStackTrace ? () => toggleExpanded(entry.id) : undefined}
            />
          );
        })}
      </div>
    </ScrollArea>
  );
};

export default LogsContainer;

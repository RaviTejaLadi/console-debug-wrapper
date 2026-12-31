import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, SearchX, Terminal } from "lucide-react";
import { Button, ButtonIcon, ButtonText } from "kalki-ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "kalki-ui/empty";
import { ContentScrollable } from "kalki-ui/content-scrollable";
import { Box } from "kalki-ui/box";
import { Badge } from "kalki-ui/badge";
import { Kbd } from "kalki-ui/kbd";
import type {
  ConsoleDensity,
  ProcessedConsoleEntry,
  TimestampFormat,
} from "../types";
import LogEntryRow from "./LogEntryRow";

export interface LogsContainerProps {
  items: ProcessedConsoleEntry[];
  density: ConsoleDensity;
  showTimestamp: boolean;
  timestampFormat: TimestampFormat;
  showSource: boolean;
  showStackTrace: boolean;
  wordWrap: boolean;
  autoScroll: boolean;
  searchTerm: string;
  isRegex: boolean;
  hasActiveFilters: boolean;
  onResetFilters?: () => void;
  pinnedIds: Set<string>;
  onTogglePin: (id: string) => void;
}

const LogsContainer: React.FC<LogsContainerProps> = ({
  items,
  density,
  showTimestamp,
  timestampFormat,
  showSource,
  showStackTrace,
  wordWrap,
  autoScroll,
  searchTerm,
  isRegex,
  hasActiveFilters,
  onResetFilters,
  pinnedIds,
  onTogglePin,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pinnedBottomRef = useRef(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevLenRef = useRef(items.length);

  const [groupOverrides, setGroupOverrides] = useState<Map<string, boolean>>(
    () => new Map()
  );

  const isGroupCollapsed = (groupId: string, defaultCollapsed: boolean) =>
    groupOverrides.get(groupId) ?? defaultCollapsed;

  const toggleGroup = (groupId: string) => {
    const target = items.find((i) => i.groupId === groupId);
    const current = isGroupCollapsed(groupId, target?.defaultCollapsed ?? false);
    setGroupOverrides((prev) => {
      const next = new Map(prev);
      next.set(groupId, !current);
      return next;
    });
  };

  const visibleItems = useMemo(() => {
    const collapsedGroups = new Set<string>();
    for (const item of items) {
      if (item.isGroupStart && item.groupId) {
        const collapsed = groupOverrides.get(item.groupId) ?? item.defaultCollapsed;
        if (collapsed) collapsedGroups.add(item.groupId);
      }
    }
    return items.filter(
      (item) => !item.ancestorGroupIds.some((ancestor) => collapsedGroups.has(ancestor))
    );
  }, [items, groupOverrides]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 56;
    pinnedBottomRef.current = nearBottom;
    if (nearBottom && unreadCount > 0) {
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    const el = scrollerRef.current;
    const added = items.length - prevLenRef.current;
    prevLenRef.current = items.length;

    if (!el) return;
    if (autoScroll && pinnedBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      const raf = window.requestAnimationFrame(() => setUnreadCount(0));
      return () => window.cancelAnimationFrame(raf);
    }
    if (added > 0 && !pinnedBottomRef.current) {
      const raf = window.requestAnimationFrame(() =>
        setUnreadCount((count) => count + added)
      );
      return () => window.cancelAnimationFrame(raf);
    }
  }, [items.length, autoScroll]);

  const scrollToLatest = () => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    pinnedBottomRef.current = true;
    setUnreadCount(0);
  };

  if (visibleItems.length === 0) {
    return (
      <Box className="cdw-logs-wrap">
        <Box className="cdw-empty-wrap">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {hasActiveFilters ? (
                  <SearchX size={20} aria-hidden="true" />
                ) : (
                  <Terminal size={20} aria-hidden="true" />
                )}
              </EmptyMedia>
              <EmptyTitle>
                {hasActiveFilters ? "No matching logs" : "Waiting for console output"}
              </EmptyTitle>
              <EmptyDescription>
                {hasActiveFilters
                  ? "No captured entries match your active level, method, or search filters."
                  : 'Call console.log("Hello") in your app or evaluate an expression below.'}
              </EmptyDescription>
            </EmptyHeader>
            {hasActiveFilters && onResetFilters ? (
              <EmptyContent>
                <Button variant="outline" size="sm" onClick={onResetFilters}>
                  Reset filters
                </Button>
              </EmptyContent>
            ) : (
              <EmptyContent>
                <Box className="cdw-empty-hints">
                  <span className="cdw-empty-hint-item">
                    <Kbd size="sm">`</Kbd> Toggle
                  </span>
                  <span className="cdw-empty-hint-item">
                    <Kbd size="sm">Ctrl/⌘ K</Kbd> Clear
                  </span>
                  <span className="cdw-empty-hint-item">
                    <Kbd size="sm">Esc</Kbd> Close
                  </span>
                </Box>
              </EmptyContent>
            )}
          </Empty>
        </Box>
      </Box>
    );
  }

  return (
    <Box className="cdw-logs-wrap">
      <ContentScrollable
        ref={scrollerRef}
        onScroll={handleScroll}
        className="cdw-logs-scroller"
        role="list"
        aria-label="Console output log stream"
      >
        {visibleItems.map((item, idx) => {
          const prevTs = idx > 0 ? visibleItems[idx - 1].entry.timestamp : undefined;
          const collapsed = item.groupId
            ? isGroupCollapsed(item.groupId, item.defaultCollapsed)
            : false;

          return (
            <LogEntryRow
              key={item.entry.id}
              item={item}
              previousTimestamp={prevTs}
              density={density}
              showTimestamp={showTimestamp}
              timestampFormat={timestampFormat}
              showSource={showSource}
              showStackTrace={showStackTrace}
              wordWrap={wordWrap}
              searchTerm={searchTerm}
              isRegex={isRegex}
              isPinned={pinnedIds.has(item.entry.id)}
              onTogglePin={onTogglePin}
              isGroupCollapsed={collapsed}
              onToggleGroup={item.isGroupStart ? toggleGroup : undefined}
            />
          );
        })}
      </ContentScrollable>

      {unreadCount > 0 && (
        <Box className="cdw-jump-latest">
          <Button variant="primary" size="xs" rounded raised onClick={scrollToLatest}>
            <ButtonIcon>
              <ArrowDown size={12} aria-hidden="true" />
            </ButtonIcon>
            <ButtonText>Jump to latest</ButtonText>
            <Badge variant="dark" size="sm" pill className="cdw-chip-count">
              {unreadCount}
            </Badge>
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default LogsContainer;

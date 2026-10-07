import React from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { filterChipClass } from '../utils/consoleTheme';

interface FilterBarProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  logCounts: Record<string, number>;
  onClearFilters: () => void;
}

const FilterBar: React.FC<FilterBarProps> = ({
  searchTerm,
  onSearchChange,
  activeFilter,
  onFilterChange,
  logCounts,
  onClearFilters,
}) => {
  const filters = [
    { key: 'all', label: 'All' },
    { key: 'log', label: 'Log' },
    { key: 'error', label: 'Error' },
    { key: 'warn', label: 'Warn' },
    { key: 'info', label: 'Info' },
    { key: 'debug', label: 'Debug' },
  ];

  const hasActiveFilters = searchTerm || activeFilter !== 'all';

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/25 px-3 py-2">
      <div className="relative min-w-40 flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search logs..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-8 bg-background pl-8 text-xs"
        />
      </div>

      <div className="flex items-center gap-1 overflow-x-auto">
        {filters.map((filter) => {
          const isActive = activeFilter === filter.key;
          return (
            <Button
              key={filter.key}
              variant={isActive ? 'default' : 'outline'}
              size="sm"
              onClick={() => onFilterChange(filter.key)}
              className={cn(
                "h-8 rounded-full px-2.5 text-xs",
                !isActive && "bg-background hover:bg-muted"
              )}
            >
              {filter.label}
              {logCounts[filter.key] > 0 && (
                <Badge
                  variant="secondary"
                  className={cn(
                    "h-4 min-w-4 border-0 px-1 font-mono text-[10px]",
                    isActive
                      ? "bg-primary-foreground/15 text-primary-foreground"
                      : filterChipClass(filter.key)
                  )}
                >
                  {logCounts[filter.key]}
                </Badge>
              )}
            </Button>
          );
        })}

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-8 rounded-full px-2 text-xs text-muted-foreground hover:text-foreground"
            title="Clear filters"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default FilterBar;

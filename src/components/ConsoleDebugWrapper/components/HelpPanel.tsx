import React from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, Keyboard, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ConsoleConfig } from '../types/console-config';
import { consoleThemeClass } from '../utils/consoleTheme';

interface HelpPanelProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ConsoleConfig['theme'];
}

const HelpPanel: React.FC<HelpPanelProps> = ({ isOpen, onClose, theme }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '`', description: 'Toggle console', category: 'General' },
    { key: 'Esc', description: 'Close console', category: 'General' },
    { key: 'Ctrl/Cmd + K', description: 'Clear all logs', category: 'Actions' },
    { key: 'Ctrl/Cmd + Shift + C', description: 'Copy all logs', category: 'Actions' },
    { key: 'Ctrl/Cmd + Shift + E', description: 'Export logs', category: 'Actions' },
  ];

  const categories = [...new Set(shortcuts.map(s => s.category))];

  return (
    createPortal(
    <div className={`${consoleThemeClass(theme)} fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]`}>
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-muted text-foreground">
              <Keyboard className="size-3.5" />
            </span>
            <h3 className="text-sm font-semibold tracking-tight">Keyboard shortcuts</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="size-8 p-0"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="max-h-96 space-y-4 overflow-y-auto p-4">
          {categories.map((category) => (
            <div key={category}>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{category}</h4>
              <div className="space-y-2">
                {shortcuts
                  .filter(shortcut => shortcut.category === category)
                  .map((shortcut, index) => (
                    <div key={index} className="flex items-center justify-between gap-3">
                      <span className="text-sm">{shortcut.description}</span>
                      <Badge variant="outline" className="bg-muted/60 font-mono text-[11px]">
                        {shortcut.key}
                      </Badge>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <HelpCircle className="size-3.5" />
            <span>Close this panel to return to the logs</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
    )
  );
};

export default HelpPanel;

import { useCallback, useState } from "react";
import type { ConsoleConfig } from "../types";
import {
  DEFAULT_CONFIG,
  readStoredConfig,
  readStoredTheme,
  storeConfig,
} from "../utils/theme";

/**
 * Manage persistent console configuration with `defaultConfig` overrides.
 */
export function useConsoleConfig(defaultConfig?: Partial<ConsoleConfig>) {
  const [config, setConfig] = useState<ConsoleConfig>(() => {
    const stored = readStoredConfig();
    const storedTheme = readStoredTheme();
    return {
      ...DEFAULT_CONFIG,
      ...stored,
      ...defaultConfig,
      theme: defaultConfig?.theme ?? stored.theme ?? storedTheme,
      redactKeys:
        defaultConfig?.redactKeys ??
        stored.redactKeys ??
        DEFAULT_CONFIG.redactKeys,
    };
  });

  const updateConfig = useCallback((patch: Partial<ConsoleConfig>) => {
    setConfig((prev) => {
      const next: ConsoleConfig = { ...prev, ...patch };
      storeConfig(next);
      return next;
    });
  }, []);

  const resetConfig = useCallback(() => {
    const next: ConsoleConfig = {
      ...DEFAULT_CONFIG,
      ...defaultConfig,
    };
    storeConfig(next);
    setConfig(next);
  }, [defaultConfig]);

  return { config, updateConfig, resetConfig };
}

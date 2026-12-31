import type { ConsoleEntry, ProcessedConsoleEntry } from "../types";
import { stringifyArgForSearch } from "./safeSerialize";

function entrySignature(entry: ConsoleEntry): string {
  const argsSig = entry.args.map(stringifyArgForSearch).join("\u0000");
  return `${entry.level}|${entry.method ?? "log"}|${entry.source ?? ""}|${argsSig}`;
}

/**
 * Transform raw entries into render-ready rows with:
 * - group / groupCollapsed / groupEnd nesting & ancestor tracking
 * - optional collapsing of consecutive identical non-group entries
 */
export function processConsoleEntries(
  entries: ConsoleEntry[],
  options: { groupRepeated: boolean }
): ProcessedConsoleEntry[] {
  const result: ProcessedConsoleEntry[] = [];
  const groupStack: string[] = [];
  let prevSig: string | null = null;

  for (const entry of entries) {
    const method = entry.method;

    if (method === "group" || method === "groupCollapsed") {
      const groupId = entry.id;
      result.push({
        entry,
        repeatCount: 1,
        groupDepth: groupStack.length,
        groupId,
        ancestorGroupIds: [...groupStack],
        isGroupStart: true,
        isGroupEnd: false,
        defaultCollapsed: method === "groupCollapsed",
      });
      groupStack.push(groupId);
      prevSig = null;
      continue;
    }

    if (method === "groupEnd") {
      if (groupStack.length > 0) {
        groupStack.pop();
      }
      prevSig = null;
      continue;
    }

    const sig = entrySignature(entry);
    const last = result[result.length - 1];

    if (
      options.groupRepeated &&
      last &&
      !last.isGroupStart &&
      !last.isGroupEnd &&
      prevSig === sig &&
      last.groupDepth === groupStack.length
    ) {
      last.repeatCount += 1;
      last.entry = {
        ...last.entry,
        timestamp: entry.timestamp,
      };
      continue;
    }

    result.push({
      entry,
      repeatCount: 1,
      groupDepth: groupStack.length,
      ancestorGroupIds: [...groupStack],
      isGroupStart: false,
      isGroupEnd: false,
      defaultCollapsed: false,
    });
    prevSig = sig;
  }

  return result;
}

export interface SerializeOptions {
  maxDepth?: number;
  maxArrayLength?: number;
  maxObjectKeys?: number;
  redactKeys?: string[];
}

const DEFAULT_MAX_DEPTH = 6;
const DEFAULT_MAX_ARRAY = 100;
const DEFAULT_MAX_KEYS = 80;

function normalizeRedactSet(keys?: string[]): Set<string> {
  const set = new Set<string>();
  if (!keys) return set;
  for (const key of keys) {
    const normalized = key.trim().toLowerCase();
    if (normalized) set.add(normalized);
  }
  return set;
}

export function shouldRedactKey(key: string, redactSet: Set<string>): boolean {
  if (redactSet.size === 0) return false;
  const lower = key.toLowerCase();
  if (redactSet.has(lower)) return true;
  for (const pattern of redactSet) {
    if (pattern.length >= 4 && lower.includes(pattern)) return true;
  }
  return false;
}

function isDomElement(value: object): value is Element {
  return (
    typeof Element !== "undefined" &&
    value instanceof Element &&
    typeof value.tagName === "string"
  );
}

/**
 * Safely convert any JavaScript value (including circular references, Errors,
 * BigInts, Maps, Sets, RegExps, Dates, DOM elements, Proxies, and Symbols)
 * into a JSON-serializable value with optional sensitive-key redaction.
 */
export function toSafeJsonValue(
  value: unknown,
  options: SerializeOptions = {},
  seen: WeakSet<object> = new WeakSet(),
  depth = 0
): unknown {
  const maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH;
  const maxArray = options.maxArrayLength ?? DEFAULT_MAX_ARRAY;
  const maxKeys = options.maxObjectKeys ?? DEFAULT_MAX_KEYS;
  const redactSet = normalizeRedactSet(options.redactKeys);

  return convert(value, depth);

  function convert(val: unknown, currentDepth: number): unknown {
    if (val === null || val === undefined) return val;
    const type = typeof val;

    if (type === "string" || type === "boolean") return val;
    if (type === "number") {
      if (Number.isNaN(val)) return "NaN";
      if (val === Infinity) return "Infinity";
      if (val === -Infinity) return "-Infinity";
      return val;
    }
    if (type === "bigint") return `${val.toString()}n`;
    if (type === "symbol") return val.toString();
    if (type === "function") {
      const fn = val as { name?: string };
      return `[Function: ${fn.name || "anonymous"}]`;
    }

    if (type !== "object") return String(val);

    const obj = val as Record<string, unknown>;
    if (seen.has(obj)) return "[Circular]";

    if (obj instanceof Date) {
      return Number.isNaN(obj.getTime()) ? "Invalid Date" : obj.toISOString();
    }

    if (obj instanceof RegExp) {
      return obj.toString();
    }

    if (typeof URL !== "undefined" && obj instanceof URL) {
      return obj.toString();
    }

    if (obj instanceof Error) {
      const errOut: Record<string, unknown> = {
        name: obj.name || "Error",
        message: obj.message,
      };
      if (obj.stack) errOut.stack = obj.stack;
      const cause = (obj as Error & { cause?: unknown }).cause;
      if (cause !== undefined && currentDepth < maxDepth) {
        seen.add(obj);
        errOut.cause = convert(cause, currentDepth + 1);
        seen.delete(obj);
      }
      return errOut;
    }

    if (typeof Promise !== "undefined" && obj instanceof Promise) {
      return "[Promise]";
    }

    if (isDomElement(obj)) {
      const id = obj.id ? `#${obj.id}` : "";
      const cls =
        typeof obj.className === "string" && obj.className.trim()
          ? `.${obj.className.trim().split(/\s+/).slice(0, 3).join(".")}`
          : "";
      return `<${obj.tagName.toLowerCase()}${id}${cls}>`;
    }

    if (currentDepth >= maxDepth) {
      if (Array.isArray(obj)) return `[Array(${obj.length})]`;
      return "[Object]";
    }

    seen.add(obj);

    try {
      if (obj instanceof Map) {
        const entries: Record<string, unknown> = {};
        let idx = 0;
        for (const [k, v] of obj.entries()) {
          if (idx >= maxKeys) {
            entries["…"] = `${obj.size - idx} more entries`;
            break;
          }
          const keyStr = String(k);
          entries[keyStr] = shouldRedactKey(keyStr, redactSet)
            ? "[REDACTED]"
            : convert(v, currentDepth + 1);
          idx++;
        }
        return { __type: `Map(${obj.size})`, entries };
      }

      if (obj instanceof Set) {
        const items: unknown[] = [];
        let idx = 0;
        for (const item of obj.values()) {
          if (idx >= maxArray) {
            items.push(`… ${obj.size - idx} more items`);
            break;
          }
          items.push(convert(item, currentDepth + 1));
          idx++;
        }
        return { __type: `Set(${obj.size})`, values: items };
      }

      if (Array.isArray(obj)) {
        const slice = obj.slice(0, maxArray).map((item) => convert(item, currentDepth + 1));
        if (obj.length > maxArray) {
          slice.push(`… ${obj.length - maxArray} more items`);
        }
        return slice;
      }

      const out: Record<string, unknown> = {};
      let keys: string[];
      try {
        keys = Object.keys(obj);
      } catch (err) {
        return `[Unreadable Object: ${err instanceof Error ? err.message : String(err)}]`;
      }

      const limit = Math.min(keys.length, maxKeys);
      for (let i = 0; i < limit; i++) {
        const key = keys[i];
        if (shouldRedactKey(key, redactSet)) {
          out[key] = "[REDACTED]";
          continue;
        }
        try {
          out[key] = convert(obj[key], currentDepth + 1);
        } catch (err) {
          out[key] = `[Getter Error: ${err instanceof Error ? err.message : String(err)}]`;
        }
      }
      if (keys.length > maxKeys) {
        out["…"] = `${keys.length - maxKeys} more keys`;
      }
      return out;
    } finally {
      seen.delete(obj);
    }
  }
}

/**
 * Redact sensitive keys recursively from logged argument lists while preserving
 * primitive values and Error instances for display.
 */
export function redactArgs(args: unknown[], redactKeys?: string[]): unknown[] {
  const redactSet = normalizeRedactSet(redactKeys);
  if (redactSet.size === 0) return args;

  return args.map((arg) => {
    if (arg === null || arg === undefined || typeof arg !== "object") return arg;
    if (arg instanceof Error || arg instanceof Date || arg instanceof RegExp) return arg;
    return toSafeJsonValue(arg, { redactKeys, maxDepth: 6 });
  });
}

/** Convert any value to a safe JSON string (never throws). */
export function safeJsonStringify(
  value: unknown,
  indentation = 2,
  options: SerializeOptions = {}
): string {
  try {
    return JSON.stringify(toSafeJsonValue(value, options), null, indentation) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Produce a compact single-line text representation for search & copy. */
export function stringifyArgForSearch(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  if (value instanceof Error) {
    return `${value.name}: ${value.message} ${value.stack ?? ""}`;
  }
  if (typeof value === "object") {
    return safeJsonStringify(value, 0, { maxDepth: 4, maxArrayLength: 30, maxObjectKeys: 30 });
  }
  return String(value);
}

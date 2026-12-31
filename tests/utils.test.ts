import { describe, expect, it } from "vitest";
import { isDebugRuntime } from "../src/utils/isDebugRuntime";
import {
  redactArgs,
  safeJsonStringify,
  toSafeJsonValue,
} from "../src/utils/safeSerialize";
import {
  formatLogEntry,
  formatLogsAsCsv,
  formatLogsAsJson,
  formatLogsAsText,
  formatTimestamp,
} from "../src/utils/formatLogText";
import { extractTableData } from "../src/utils/tableData";
import { formatConsoleArgs } from "../src/utils/formatConsoleArgs";
import { processConsoleEntries } from "../src/utils/processEntries";
import type { ConsoleEntry } from "../src/types";

describe("isDebugRuntime", () => {
  it("returns true for local development hosts", () => {
    expect(isDebugRuntime("localhost")).toBe(true);
    expect(isDebugRuntime("127.0.0.1")).toBe(true);
    expect(isDebugRuntime("::1")).toBe(true);
    expect(isDebugRuntime("[::1]")).toBe(true);
    expect(isDebugRuntime("myapp.local")).toBe(true);
  });

  it("returns false for public hosts", () => {
    expect(isDebugRuntime("kalki-ui.vercel.app")).toBe(false);
    expect(isDebugRuntime("example.com")).toBe(false);
    expect(isDebugRuntime("localhost.example.com")).toBe(false);
  });
});

describe("safeSerialize", () => {
  it("handles circular references safely", () => {
    const a: Record<string, unknown> = { name: "root" };
    a.self = a;
    const safe = toSafeJsonValue(a) as Record<string, unknown>;
    expect(safe.name).toBe("root");
    expect(safe.self).toBe("[Circular]");
    expect(() => safeJsonStringify(a)).not.toThrow();
  });

  it("serializes BigInt, Symbol, Map, Set, Date, RegExp, and Error", () => {
    const err = new Error("Boom");
    const safe = toSafeJsonValue({
      big: BigInt("9007199254740993"),
      sym: Symbol("id"),
      map: new Map([["a", 1]]),
      set: new Set(["x", "y"]),
      date: new Date("2026-01-01T00:00:00.000Z"),
      re: /abc/gi,
      err,
      fn: function sample() {},
    }) as Record<string, unknown>;

    expect(safe.big).toBe("9007199254740993n");
    expect(safe.sym).toBe("Symbol(id)");
    expect(safe.map).toEqual({ __type: "Map(1)", entries: { a: 1 } });
    expect(safe.set).toEqual({ __type: "Set(2)", values: ["x", "y"] });
    expect(safe.date).toBe("2026-01-01T00:00:00.000Z");
    expect(safe.re).toBe("/abc/gi");
    expect((safe.err as Record<string, unknown>).message).toBe("Boom");
    expect(safe.fn).toBe("[Function: sample]");
  });

  it("redacts sensitive object keys case-insensitively", () => {
    const redacted = redactArgs(
      [
        "Auth payload",
        {
          user: "ravi",
          password: "secret-value",
          headers: { Authorization: "Bearer xyz", "x-api-key": "123" },
        },
      ],
      ["password", "authorization", "api-key"]
    );
    expect(redacted[0]).toBe("Auth payload");
    expect(redacted[1]).toEqual({
      user: "ravi",
      password: "[REDACTED]",
      headers: { Authorization: "[REDACTED]", "x-api-key": "[REDACTED]" },
    });
  });

  it("survives throwing getters without crashing", () => {
    const hostile = {
      get bad() {
        throw new Error("getter exploded");
      },
      ok: 42,
    };
    const safe = toSafeJsonValue(hostile) as Record<string, unknown>;
    expect(safe.ok).toBe(42);
    expect(safe.bad).toContain("Getter Error: getter exploded");
  });
});

describe("extractTableData", () => {
  it("extracts columns and rows from arrays of objects", () => {
    const table = extractTableData([
      { fruit: "Apple", qty: 3 },
      { fruit: "Mango", qty: 5, organic: true },
    ]);
    expect(table?.columns).toEqual(["fruit", "qty", "organic"]);
    expect(table?.rows).toHaveLength(2);
    expect(table?.rows[1].index).toBe("1");
  });

  it("respects column filter argument", () => {
    const table = extractTableData([{ a: 1, b: 2, c: 3 }], ["a", "c"]);
    expect(table?.columns).toEqual(["a", "c"]);
  });

  it("returns null for empty arrays or primitives", () => {
    expect(extractTableData([])).toBeNull();
    expect(extractTableData("hello")).toBeNull();
  });
});

describe("processConsoleEntries", () => {
  const base = (id: string, overrides: Partial<ConsoleEntry>): ConsoleEntry => ({
    id,
    timestamp: new Date("2026-01-01T10:00:00.000Z"),
    level: "log",
    method: "log",
    args: ["hello"],
    ...overrides,
  });

  it("collapses consecutive identical entries when groupRepeated is enabled", () => {
    const entries = [
      base("1", { args: ["ping"] }),
      base("2", { args: ["ping"], timestamp: new Date("2026-01-01T10:00:01.000Z") }),
      base("3", { args: ["ping"], timestamp: new Date("2026-01-01T10:00:02.000Z") }),
      base("4", { args: ["pong"] }),
    ];
    const processed = processConsoleEntries(entries, { groupRepeated: true });
    expect(processed).toHaveLength(2);
    expect(processed[0].repeatCount).toBe(3);
    expect(processed[1].repeatCount).toBe(1);
  });

  it("tracks group nesting depth and defaultCollapsed state", () => {
    const entries = [
      base("g1", { method: "groupCollapsed", args: ["Section"] }),
      base("c1", { args: ["inside"] }),
      base("ge1", { method: "groupEnd", args: [] }),
      base("r1", { args: ["root"] }),
    ];
    const processed = processConsoleEntries(entries, { groupRepeated: true });
    expect(processed).toHaveLength(3);
    expect(processed[0].isGroupStart).toBe(true);
    expect(processed[0].defaultCollapsed).toBe(true);
    expect(processed[1].groupDepth).toBe(1);
    expect(processed[1].ancestorGroupIds).toEqual(["g1"]);
    expect(processed[2].groupDepth).toBe(0);
  });
});

describe("formatLogText", () => {
  const sample: ConsoleEntry[] = [
    {
      id: "1",
      timestamp: new Date("2026-01-01T10:00:00.000Z"),
      level: "warn",
      method: "warn",
      source: "App.tsx:12",
      args: ['Slow "API", retry'],
    },
  ];

  it("formats JSON, CSV, and plain text exports", () => {
    const json = JSON.parse(formatLogsAsJson(sample));
    expect(json[0].level).toBe("warn");
    expect(json[0].source).toBe("App.tsx:12");

    const csv = formatLogsAsCsv(sample);
    expect(csv).toContain('"Slow ""API"", retry"');

    const text = formatLogsAsText(sample, true);
    expect(text).toContain("[WARN]");
    expect(text).toContain("App.tsx:12");
    expect(formatLogEntry(sample[0], false)).toContain('Slow "API", retry');
  });

  it("formats timestamps across all modes", () => {
    const t0 = new Date("2026-01-01T10:00:00.000Z");
    const t1 = new Date("2026-01-01T10:00:00.042Z");
    expect(formatTimestamp(t0, "off")).toBe("");
    expect(formatTimestamp(t0, "iso")).toBe("2026-01-01T10:00:00.000Z");
    expect(formatTimestamp(t0, "relative")).toBe("+0ms");
    expect(formatTimestamp(t1, "relative", t0)).toBe("+42ms");
  });
});

describe("formatConsoleArgs", () => {
  it("interpolates React-style %o and %s format strings cleanly", () => {
    const err = new Error("Render crash");
    const parts = formatConsoleArgs([
      "%o\n\n%s\n\n%s\n",
      err,
      "The above error occurred in <Widget>.",
      "React will recreate the tree.",
    ]);
    expect(parts).toHaveLength(2);
    expect(parts[0]).toEqual({ kind: "value", value: err });
    expect(parts[1]).toEqual({
      kind: "text",
      text: "The above error occurred in <Widget>.\n\nReact will recreate the tree.",
    });
  });

  it("handles %d, %f, %%, %c, and extra trailing arguments", () => {
    const parts = formatConsoleArgs([
      "%cCount: %d, ratio: %f (100%%)",
      "color: red",
      42.9,
      3.14,
      { extra: true },
    ]);
    expect(parts).toEqual([
      { kind: "text", text: "Count: 42, ratio: 3.14 (100%)" },
      { kind: "value", value: { extra: true } },
    ]);
  });
});

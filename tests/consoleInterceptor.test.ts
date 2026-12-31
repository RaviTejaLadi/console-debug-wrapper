import { afterEach, describe, expect, it, vi } from "vitest";
import { createConsoleInterceptor } from "../src/utils/consoleInterceptor";
import type { ConsoleEntry } from "../src/types";

describe("ConsoleInterceptor", () => {
  const activeInstances: ReturnType<typeof createConsoleInterceptor>[] = [];

  const create = (opts?: Parameters<typeof createConsoleInterceptor>[0]) => {
    const instance = createConsoleInterceptor({
      watchIntegrity: false,
      captureGlobalErrors: false,
      captureRejections: false,
      ...opts,
    });
    activeInstances.push(instance);
    return instance;
  };

  afterEach(() => {
    activeInstances.splice(0).forEach((inst) => inst.destroy());
    vi.restoreAllMocks();
  });

  it("captures standard methods and replays buffered logs", () => {
    const interceptor = create();
    const received: ConsoleEntry[] = [];
    interceptor.ensureInitialized();

    console.log("before subscribe");
    const unsub = interceptor.subscribe((entry) => received.push(entry));
    console.warn("after subscribe");
    unsub();

    expect(received).toHaveLength(2);
    expect(received[0].args[0]).toBe("before subscribe");
    expect(received[1].level).toBe("warn");
  });

  it("supports pause and resume without losing existing entries", () => {
    const interceptor = create();
    interceptor.ensureInitialized();

    console.log("first");
    interceptor.pause();
    expect(interceptor.isPaused()).toBe(true);
    console.log("ignored while paused");
    interceptor.resume();
    expect(interceptor.isPaused()).toBe(false);
    console.log("resumed");

    const logs = interceptor.getLogs();
    expect(logs.map((l) => l.args[0])).toEqual(["first", "resumed"]);
  });

  it("tracks count, countReset, time, and timeEnd", () => {
    const interceptor = create();
    interceptor.ensureInitialized();

    console.count("renders");
    console.count("renders");
    console.countReset("renders");
    console.time("job");
    console.timeEnd("job");

    const logs = interceptor.getLogs();
    expect(logs[0].args[0]).toBe("renders: 1");
    expect(logs[1].args[0]).toBe("renders: 2");
    expect(logs[2].args[0]).toContain("reset");
    expect(logs[3].method).toBe("timeEnd");
    expect(typeof logs[3].durationMs).toBe("number");
  });

  it("only logs console.assert when the condition is falsy", () => {
    const interceptor = create();
    interceptor.ensureInitialized();

    console.assert(true, "should not capture");
    console.assert(false, "failed check");

    const logs = interceptor.getLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0].level).toBe("error");
    expect(logs[0].method).toBe("assert");
    expect(logs[0].args[0]).toBe("failed check");
  });

  it("redacts sensitive keys and applies beforeCapture filter", () => {
    const interceptor = create({
      redactKeys: ["secret"],
      beforeCapture: (entry) => (entry.args[0] === "drop-me" ? null : entry),
    });
    interceptor.ensureInitialized();

    console.log("drop-me");
    console.log("payload", { user: "alice", secret: "top-secret" });

    const logs = interceptor.getLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0].args[1]).toEqual({ user: "alice", secret: "[REDACTED]" });
  });

  it("clears buffer and notifies listeners on clearCaptured", () => {
    const interceptor = create();
    const onClear = vi.fn();
    interceptor.onClear(onClear);
    interceptor.ensureInitialized();

    console.log("temp");
    expect(interceptor.getLogs()).toHaveLength(1);
    interceptor.clearCaptured(false);
    expect(interceptor.getLogs()).toHaveLength(0);
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("restores original console methods on destroy", () => {
    const origLog = console.log;
    const interceptor = create();
    interceptor.ensureInitialized();
    expect(console.log).not.toBe(origLog);
    interceptor.destroy();
    expect(console.log).toBe(origLog);
  });
});

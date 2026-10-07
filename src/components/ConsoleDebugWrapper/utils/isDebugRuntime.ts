/**
 * Decide whether the debug UI should render when the consumer did not pass `enabled`.
 *
 * Published builds cannot trust `import.meta.env.DEV`: library bundlers replace it
 * while compiling the package, and app bundlers do not transform that check inside
 * node_modules. A local hostname is a stable signal for day-to-day development.
 */
export function isDebugRuntime(): boolean {
  if (typeof window === "undefined") return false;

  const host = window.location.hostname;
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".local")
  );
}

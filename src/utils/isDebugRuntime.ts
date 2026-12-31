/**
 * Decide whether the debug console should render when `enabled` is omitted.
 *
 * Published library builds cannot rely on `import.meta.env.DEV` because bundlers
 * inline it while building the package rather than in the consumer app.
 * Checking for local development hostnames gives a safe, deterministic default.
 */
export function isDebugRuntime(hostname?: string): boolean {
  if (hostname === undefined && typeof window === "undefined") {
    return false;
  }

  const host = (hostname ?? window.location.hostname).toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".local")
  );
}

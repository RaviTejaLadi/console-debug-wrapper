export type FormattedArgPart =
  | { kind: "text"; text: string }
  | { kind: "value"; value: unknown };

const SPECIFIER_RE = /(%%|%[sdifoOc])/g;

/**
 * Parse browser `console.*` printf-style format specifiers (`%s`, `%d`, `%i`,
 * `%f`, `%o`, `%O`, `%c`, `%%`) into clean display parts.
 *
 * Examples:
 * - `["%o\n\n%s\n", err, "Occurred in <App>"]` -> `[value(err), text("\n\nOccurred in <App>\n")]`
 * - `["Hello %s (%d)", "world", 3]` -> `[text("Hello world (3)")]`
 * - `["%cStyled", "color: red", "extra"]` -> `[text("Styled"), value("extra")]`
 */
export function formatConsoleArgs(args: unknown[]): FormattedArgPart[] {
  if (args.length === 0) return [];
  const first = args[0];

  if (typeof first !== "string" || args.length === 1 || !SPECIFIER_RE.test(first)) {
    SPECIFIER_RE.lastIndex = 0;
    return args.map((value) => ({ kind: "value", value }));
  }

  SPECIFIER_RE.lastIndex = 0;
  const parts: FormattedArgPart[] = [];
  let argIndex = 1;
  let lastIndex = 0;
  let textBuffer = "";

  const flushText = () => {
    if (textBuffer) {
      // Collapse excessive blank runs left behind by `%o\n\n%s\n\n%s\n`
      const normalized = textBuffer.replace(/\n{3,}/g, "\n\n");
      if (normalized.trim().length > 0) {
        parts.push({ kind: "text", text: normalized.trim() });
      }
      textBuffer = "";
    }
  };

  let match: RegExpExecArray | null;
  while ((match = SPECIFIER_RE.exec(first)) !== null) {
    textBuffer += first.slice(lastIndex, match.index);
    const token = match[0];
    lastIndex = match.index + token.length;

    if (token === "%%") {
      textBuffer += "%";
      continue;
    }

    if (argIndex >= args.length) {
      textBuffer += token;
      continue;
    }

    const current = args[argIndex++];
    if (token === "%s") {
      textBuffer += String(current);
    } else if (token === "%d" || token === "%i") {
      const parsed =
        typeof current === "symbol" ? NaN : parseInt(String(current), 10);
      textBuffer += Number.isNaN(parsed) ? "NaN" : String(parsed);
    } else if (token === "%f") {
      const parsed =
        typeof current === "symbol" ? NaN : parseFloat(String(current));
      textBuffer += Number.isNaN(parsed) ? "NaN" : String(parsed);
    } else if (token === "%c") {
      // Consume CSS style argument so raw style strings don't pollute log rows.
      continue;
    } else {
      // %o / %O keep rich object/Error inspection intact
      flushText();
      parts.push({ kind: "value", value: current });
    }
  }

  textBuffer += first.slice(lastIndex);
  flushText();

  while (argIndex < args.length) {
    parts.push({ kind: "value", value: args[argIndex++] });
  }

  return parts;
}

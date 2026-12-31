export interface ExtractedTableData {
  columns: string[];
  rows: Array<{ index: string; values: Record<string, unknown> }>;
}

/**
 * Safely turn `console.table(data, columns?)` input into structured rows & columns.
 * Returns `null` when the argument cannot be presented as a table.
 */
export function extractTableData(
  data: unknown,
  requestedColumns?: unknown
): ExtractedTableData | null {
  if (!data || typeof data !== "object") return null;

  const columnFilter = Array.isArray(requestedColumns)
    ? requestedColumns.map((c) => String(c))
    : undefined;

  const rows: Array<{ index: string; values: Record<string, unknown> }> = [];
  const columnSet = new Set<string>();

  if (Array.isArray(data)) {
    if (data.length === 0) return null;
    for (let i = 0; i < Math.min(data.length, 200); i++) {
      const item = data[i];
      if (item !== null && typeof item === "object" && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;
        const keys = columnFilter ?? Object.keys(record);
        keys.forEach((k) => columnSet.add(k));
        rows.push({ index: String(i), values: record });
      } else {
        columnSet.add("Values");
        rows.push({ index: String(i), values: { Values: item } });
      }
    }
  } else {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0) return null;
    for (const [key, item] of entries.slice(0, 200)) {
      if (item !== null && typeof item === "object" && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;
        const keys = columnFilter ?? Object.keys(record);
        keys.forEach((k) => columnSet.add(k));
        rows.push({ index: key, values: record });
      } else {
        columnSet.add("Values");
        rows.push({ index: key, values: { Values: item } });
      }
    }
  }

  const columns = Array.from(columnSet);
  if (columns.length === 0 || rows.length === 0) return null;
  return { columns, rows };
}

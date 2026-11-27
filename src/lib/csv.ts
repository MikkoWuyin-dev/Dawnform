/**
 * One CSV path for every export control in the app (DataGrid, Analytics, Orders, Dashboard).
 * Previously each screen had its own ad-hoc blob code — or no code at all.
 */

export type CsvValue = string | number | null | undefined;

const escapeCell = (value: CsvValue) => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toCsv(headers: string[], rows: CsvValue[][]): string {
  return [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
}

/** Builds the blob client-side and triggers a real browser download. */
export function downloadCsv(filename: string, headers: string[], rows: CsvValue[][]): void {
  const csv = toCsv(headers, rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

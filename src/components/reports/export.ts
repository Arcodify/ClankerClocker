export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export const csvRows = (rows: unknown[][]) => rows.map((row) => row.map(escape).join(","));
export const csv = (headers: string[], rows: unknown[][]) => [headers.join(","), ...csvRows(rows)].join("\n");
export const hours = (seconds: number) => (seconds / 3600).toFixed(2);

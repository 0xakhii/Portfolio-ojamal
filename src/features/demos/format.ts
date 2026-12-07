export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "–";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / 1024 / 1024).toFixed(2)} MiB`;
}
export const STATUS_LABEL = {
  stable: "Stable",
  beta: "Beta",
  experimental: "Experimental",
  archived: "Archived",
} as const;

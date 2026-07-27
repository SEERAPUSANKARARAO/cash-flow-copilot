// Indian-numbering currency + date helpers used across the UI.

export function inr(n: number): string {
  if (!Number.isFinite(n)) return "₹0";
  const sign = n < 0 ? "-" : "";
  return sign + "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");
}

/** Compact INR for tight spaces: ₹3.1L, ₹1.2Cr. */
export function inrCompact(n: number): string {
  if (!Number.isFinite(n)) return "₹0";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(1)}Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(1)}L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(0)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

/** "2026-08-12" -> "12 Aug". */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  if (!y || !m || !d) return iso;
  return `${d} ${months[m - 1]}`;
}

/** "2026-08-12" -> "12 Aug 2026". */
export function longDate(iso: string): string {
  const [y] = iso.split("-").map(Number);
  return `${shortDate(iso)} ${y}`;
}

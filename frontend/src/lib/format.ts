// Indonesian number formatting: "." thousands, "," decimals.
function group(intPart: string) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function fmtNum(n: number, decimals = 1) {
  const neg = n < 0;
  const [i, d] = Math.abs(n).toFixed(decimals).split(".");
  return `${neg ? "-" : ""}${group(i)}${d ? "," + d : ""}`;
}

export const fmtKg = (n: number) => `${fmtNum(n, 1)} kg`;
export const fmtRp = (n: number) => `Rp ${fmtNum(Math.round(n), 0)}`;
export const fmtPct = (n: number) => `${fmtNum(n, 1)}%`;

export function fmtSigned(n: number, decimals = 1) {
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}${fmtNum(Math.abs(n), decimals)}`;
}

export function parseId(input: string): number {
  const s = input.trim();
  if (!s) return NaN;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  return Number(normalized);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function fmtDate(iso: string, withYear = true) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[m - 1]}${withYear ? " " + y : ""}`;
}

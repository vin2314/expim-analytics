export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function marginPct(profit: number, revenue: number): number {
  if (revenue === 0) return 0;
  return Math.round((profit / revenue) * 10000) / 100;
}

export function formatMoney(n: number): string {
  const rounded = Math.round(n);
  return `${new Intl.NumberFormat("ru-RU").format(rounded)}\u00a0₽`;
}

export function formatMoneyExact(n: number): string {
  const hasCents = Math.round(n * 100) % 100 !== 0;
  return `${new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n)}\u00a0₽`;
}

export function formatPct(n: number): string {
  return `${n.toFixed(2).replace(".", ",")}%`;
}

export function formatQty(n: number): string {
  return `${new Intl.NumberFormat("ru-RU").format(n)}\u00a0шт`;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}.${month}.${year}`;
}

export function formatDateShort(iso: string): string {
  const [, month, day] = iso.split("-");
  if (!month || !day) return iso;
  return `${day}.${month}`;
}

export const MARKETPLACE_LABEL: Record<"ozon" | "wb", string> = {
  ozon: "Ozon",
  wb: "Wildberries",
};

export const MARKETPLACE_SHORT: Record<"ozon" | "wb", string> = {
  ozon: "Ozon",
  wb: "WB",
};

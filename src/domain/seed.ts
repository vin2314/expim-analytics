import type { StoreState } from "./types";

/** Canonical EXPIM test dataset. Dates are ISO (year 2026). */
export const SEED_STATE: StoreState = {
  products: [
    { id: "p-a", name: "Товар А" },
    { id: "p-b", name: "Товар Б" },
  ],
  receipts: [
    { id: "r-1", date: "2026-12-01", productId: "p-a", qty: 1, unitCost: 800 },
    { id: "r-2", date: "2026-12-03", productId: "p-a", qty: 3, unitCost: 1000 },
    { id: "r-3", date: "2026-12-04", productId: "p-b", qty: 5, unitCost: 600 },
  ],
  sales: [
    {
      id: "s-1",
      date: "2026-12-05",
      marketplace: "ozon",
      productId: "p-a",
      qty: 2,
      unitPrice: 1500,
      commission: 300,
      logistics: 100,
      ads: 150,
    },
    {
      id: "s-2",
      date: "2026-12-06",
      marketplace: "wb",
      productId: "p-a",
      qty: 1,
      unitPrice: 1500,
      commission: 150,
      logistics: 50,
      ads: 100,
    },
    {
      id: "s-3",
      date: "2026-12-07",
      marketplace: "ozon",
      productId: "p-b",
      qty: 2,
      unitPrice: 1200,
      commission: 240,
      logistics: 120,
      ads: 80,
    },
  ],
};

export const FULL_PERIOD = { from: "2026-12-01", to: "2026-12-07" } as const;

export const PERIOD_PRESETS = [
  { id: "all", label: "Весь период", from: "2026-12-01", to: "2026-12-07" },
  { id: "early", label: "01–05 дек", from: "2026-12-01", to: "2026-12-05" },
  { id: "sales", label: "05–07 дек", from: "2026-12-05", to: "2026-12-07" },
] as const;

export function cloneSeed(): StoreState {
  return structuredClone(SEED_STATE);
}

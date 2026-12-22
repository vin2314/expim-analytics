import { formatDateShort, formatMoney } from "./money";
import type {
  FifoSlice,
  Receipt,
  Sale,
  SaleValidation,
  StoreState,
} from "./types";

export interface FifoRun {
  allocationsBySaleId: Record<string, FifoSlice[]>;
  remainingByLotId: Record<string, number>;
  shortfall: {
    saleId: string;
    productId: string;
    requested: number;
    available: number;
    missing: number;
  } | null;
}

function byDateThenId<T extends { date: string; id: string }>(a: T, b: T): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}

export function sortReceipts(receipts: Receipt[]): Receipt[] {
  return [...receipts].sort(byDateThenId);
}

export function sortSales(sales: Sale[]): Sale[] {
  return [...sales].sort(byDateThenId);
}

/**
 * Chronological FIFO: receipts and sales with date <= asOf (inclusive).
 * On the same day, receipts are consumed in id order; sales after all
 * same-day earlier sales (also by id).
 */
export function runFifo(
  receipts: Receipt[],
  sales: Sale[],
  asOf?: string,
): FifoRun {
  const lots = sortReceipts(
    asOf ? receipts.filter((r) => r.date <= asOf) : receipts,
  );
  const orderedSales = sortSales(
    asOf ? sales.filter((s) => s.date <= asOf) : sales,
  );

  const remainingByLotId: Record<string, number> = {};
  for (const lot of lots) remainingByLotId[lot.id] = lot.qty;

  const allocationsBySaleId: Record<string, FifoSlice[]> = {};
  let shortfall: FifoRun["shortfall"] = null;

  for (const sale of orderedSales) {
    let need = sale.qty;
    const slices: FifoSlice[] = [];

    for (const lot of lots) {
      if (lot.productId !== sale.productId) continue;
      if (lot.date > sale.date) continue;
      const left = remainingByLotId[lot.id] ?? 0;
      if (left <= 0) continue;
      const take = Math.min(left, need);
      remainingByLotId[lot.id] = left - take;
      slices.push({
        lotId: lot.id,
        receiptDate: lot.date,
        qty: take,
        unitCost: lot.unitCost,
        cost: take * lot.unitCost,
      });
      need -= take;
      if (need === 0) break;
    }

    allocationsBySaleId[sale.id] = slices;

    if (need > 0 && !shortfall) {
      shortfall = {
        saleId: sale.id,
        productId: sale.productId,
        requested: sale.qty,
        available: sale.qty - need,
        missing: need,
      };
    }
  }

  return { allocationsBySaleId, remainingByLotId, shortfall };
}

export function allocationFormula(slices: FifoSlice[]): string {
  if (slices.length === 0) return "партии не найдены";
  return slices
    .map(
      (s) =>
        `${s.qty} шт × ${formatMoney(s.unitCost)} (от ${formatDateShort(s.receiptDate)})`,
    )
    .join(" + ");
}

export function productAvailable(
  state: StoreState,
  productId: string,
  asOf?: string,
): number {
  const run = runFifo(state.receipts, state.sales, asOf);
  return state.receipts
    .filter((r) => r.productId === productId && (!asOf || r.date <= asOf))
    .reduce((sum, r) => sum + (run.remainingByLotId[r.id] ?? 0), 0);
}

export function validateNewSale(
  state: StoreState,
  draft: Omit<Sale, "id"> & { id?: string },
): SaleValidation {
  const product = state.products.find((p) => p.id === draft.productId);
  const name = product?.name ?? "товар";
  const asOf = draft.date;
  const availableAtDate = productAvailable(state, draft.productId, asOf);

  if (draft.qty <= 0) {
    return { ok: false, available: availableAtDate, message: "Количество должно быть больше нуля." };
  }

  const candidate: Sale = {
    id: draft.id ?? `s-draft-${Date.now()}`,
    date: draft.date,
    marketplace: draft.marketplace,
    productId: draft.productId,
    qty: draft.qty,
    unitPrice: draft.unitPrice,
    commission: draft.commission,
    logistics: draft.logistics,
    ads: draft.ads,
  };

  const run = runFifo(state.receipts, [...state.sales, candidate]);
  if (!run.shortfall) {
    return { ok: true, available: availableAtDate };
  }

  if (run.shortfall.saleId === candidate.id) {
    return {
      ok: false,
      available: availableAtDate,
      message: `Недостаточно остатка по «${name}» на ${asOf.split("-").reverse().join(".")}: доступно ${availableAtDate} шт, запрошено ${draft.qty} шт.`,
    };
  }

  const blocked = state.sales.find((s) => s.id === run.shortfall?.saleId);
  const blockedProduct = state.products.find((p) => p.id === run.shortfall?.productId);
  return {
    ok: false,
    available: availableAtDate,
    message: `Операция оставит недостаточно товара для продажи от ${blocked ? blocked.date.split("-").reverse().join(".") : "последующей даты"} («${blockedProduct?.name ?? name}»). На выбранную дату доступно ${availableAtDate} шт.`,
  };
}

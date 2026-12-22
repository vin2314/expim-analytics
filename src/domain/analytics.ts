import { allocationFormula, runFifo, sortReceipts, sortSales } from "./fifo";
import { marginPct } from "./money";
import type {
  Analytics,
  LotRemaining,
  MarketplaceRow,
  Period,
  ProductRow,
  SaleComputation,
  StoreState,
} from "./types";
import type { Marketplace } from "./types";

function productName(state: StoreState, productId: string): string {
  return state.products.find((p) => p.id === productId)?.name ?? productId;
}

export function dataBounds(state: StoreState): Period {
  const dates = [
    ...state.receipts.map((r) => r.date),
    ...state.sales.map((s) => s.date),
  ].sort();
  if (dates.length === 0) return { from: "2026-12-01", to: "2026-12-07" };
  return { from: dates[0], to: dates[dates.length - 1] };
}

export function computeAnalytics(state: StoreState, period: Period): Analytics {
  const fifo = runFifo(state.receipts, state.sales, period.to);
  const receipts = sortReceipts(state.receipts.filter((r) => r.date <= period.to));

  const allSales = sortSales(state.sales.filter((s) => s.date <= period.to));
  const sales: SaleComputation[] = allSales.map((sale) => {
    const allocations = fifo.allocationsBySaleId[sale.id] ?? [];
    const revenue = sale.qty * sale.unitPrice;
    const cogs = allocations.reduce((sum, a) => sum + a.cost, 0);
    const expenses = sale.commission + sale.logistics + sale.ads;
    const profit = revenue - cogs - expenses;
    const inPeriod = sale.date >= period.from && sale.date <= period.to;
    return {
      sale,
      productName: productName(state, sale.productId),
      revenue,
      cogs,
      expenses,
      commission: sale.commission,
      logistics: sale.logistics,
      ads: sale.ads,
      profit,
      margin: marginPct(profit, revenue),
      allocations,
      formula: allocationFormula(allocations),
      inPeriod,
    };
  });

  const periodSales = sales.filter((s) => s.inPeriod);

  const kpisBase = periodSales.reduce(
    (acc, s) => {
      acc.revenue += s.revenue;
      acc.cogs += s.cogs;
      acc.expenses += s.expenses;
      acc.commission += s.commission;
      acc.logistics += s.logistics;
      acc.ads += s.ads;
      acc.profit += s.profit;
      return acc;
    },
    {
      revenue: 0,
      cogs: 0,
      expenses: 0,
      commission: 0,
      logistics: 0,
      ads: 0,
      profit: 0,
    },
  );

  const lots: LotRemaining[] = receipts.map((lot) => {
    const remainingQty = fifo.remainingByLotId[lot.id] ?? 0;
    return {
      lotId: lot.id,
      productId: lot.productId,
      productName: productName(state, lot.productId),
      date: lot.date,
      originalQty: lot.qty,
      remainingQty,
      unitCost: lot.unitCost,
      remainingValue: remainingQty * lot.unitCost,
    };
  });

  const stockQty = lots.reduce((s, l) => s + l.remainingQty, 0);
  const stockValue = lots.reduce((s, l) => s + l.remainingValue, 0);

  const productIds = [...new Set(state.products.map((p) => p.id))];
  const extraIds = [
    ...receipts.map((r) => r.productId),
    ...periodSales.map((s) => s.sale.productId),
  ];
  for (const id of extraIds) if (!productIds.includes(id)) productIds.push(id);

  const byProduct: ProductRow[] = productIds.map((productId) => {
    const rows = periodSales.filter((s) => s.sale.productId === productId);
    const remaining = lots.filter((l) => l.productId === productId);
    const revenue = rows.reduce((s, r) => s + r.revenue, 0);
    const profit = rows.reduce((s, r) => s + r.profit, 0);
    return {
      productId,
      productName: productName(state, productId),
      qtySold: rows.reduce((s, r) => s + r.sale.qty, 0),
      revenue,
      cogs: rows.reduce((s, r) => s + r.cogs, 0),
      expenses: rows.reduce((s, r) => s + r.expenses, 0),
      profit,
      margin: marginPct(profit, revenue),
      remainingQty: remaining.reduce((s, l) => s + l.remainingQty, 0),
      remainingValue: remaining.reduce((s, l) => s + l.remainingValue, 0),
    };
  });

  const markets: Marketplace[] = ["ozon", "wb"];
  const byMarketplace: MarketplaceRow[] = markets.map((marketplace) => {
    const rows = periodSales.filter((s) => s.sale.marketplace === marketplace);
    const revenue = rows.reduce((s, r) => s + r.revenue, 0);
    const profit = rows.reduce((s, r) => s + r.profit, 0);
    return {
      marketplace,
      qtySold: rows.reduce((s, r) => s + r.sale.qty, 0),
      revenue,
      cogs: rows.reduce((s, r) => s + r.cogs, 0),
      expenses: rows.reduce((s, r) => s + r.expenses, 0),
      commission: rows.reduce((s, r) => s + r.commission, 0),
      logistics: rows.reduce((s, r) => s + r.logistics, 0),
      ads: rows.reduce((s, r) => s + r.ads, 0),
      profit,
      margin: marginPct(profit, revenue),
    };
  });

  return {
    period,
    kpis: {
      ...kpisBase,
      margin: marginPct(kpisBase.profit, kpisBase.revenue),
      stockQty,
      stockValue,
    },
    sales,
    periodSales,
    lots,
    byProduct,
    byMarketplace,
  };
}

import { describe, expect, it } from "vitest";
import { computeAnalytics } from "./analytics";
import { allocationFormula, productAvailable, runFifo, validateNewSale } from "./fifo";
import { addReceipt, tryAddSale } from "./mutations";
import { cloneSeed, FULL_PERIOD, SEED_STATE } from "./seed";
import type { StoreState } from "./types";

describe("EXPIM FIFO — тестовый набор", () => {
  it("совпадает с эталонными итогами: 6900 / 4000 / 1290 / 1610 / 23.33% / 4 шт на 2800 ₽", () => {
    const a = computeAnalytics(SEED_STATE, FULL_PERIOD);
    expect(a.kpis.revenue).toBe(6900);
    expect(a.kpis.cogs).toBe(4000);
    expect(a.kpis.expenses).toBe(1290);
    expect(a.kpis.commission).toBe(690);
    expect(a.kpis.logistics).toBe(270);
    expect(a.kpis.ads).toBe(330);
    expect(a.kpis.profit).toBe(1610);
    expect(a.kpis.margin).toBe(23.33);
    expect(a.kpis.stockQty).toBe(4);
    expect(a.kpis.stockValue).toBe(2800);

    const ozonA = a.periodSales.find((s) => s.sale.id === "s-1");
    expect(ozonA).toMatchObject({
      revenue: 3000,
      cogs: 1800,
      expenses: 550,
      profit: 650,
      margin: 21.67,
    });

    const wbA = a.periodSales.find((s) => s.sale.id === "s-2");
    expect(wbA).toMatchObject({
      revenue: 1500,
      cogs: 1000,
      expenses: 300,
      profit: 200,
      margin: 13.33,
    });

    const ozonB = a.periodSales.find((s) => s.sale.id === "s-3");
    expect(ozonB).toMatchObject({
      revenue: 2400,
      cogs: 1200,
      expenses: 440,
      profit: 760,
      margin: 31.67,
    });

    const restA = a.lots.filter((l) => l.productId === "p-a" && l.remainingQty > 0);
    expect(restA).toHaveLength(1);
    expect(restA[0]).toMatchObject({
      remainingQty: 1,
      unitCost: 1000,
      remainingValue: 1000,
      date: "2026-12-03",
    });

    const restB = a.lots.filter((l) => l.productId === "p-b" && l.remainingQty > 0);
    expect(restB).toHaveLength(1);
    expect(restB[0]).toMatchObject({
      remainingQty: 3,
      unitCost: 600,
      remainingValue: 1800,
    });
  });

  it("раскладывает продажу 05.12 Ozon «Товар А» на две партии FIFO", () => {
    const a = computeAnalytics(SEED_STATE, FULL_PERIOD);
    const sale = a.periodSales.find((s) => s.sale.id === "s-1");
    expect(sale).toBeDefined();
    expect(sale!.allocations).toEqual([
      { lotId: "r-1", receiptDate: "2026-12-01", qty: 1, unitCost: 800, cost: 800 },
      { lotId: "r-2", receiptDate: "2026-12-03", qty: 1, unitCost: 1000, cost: 1000 },
    ]);
    expect(sale!.cogs).toBe(1800);
    expect(sale!.formula).toMatch(/1 шт × 800/);
    expect(sale!.formula).toMatch(/01\.12/);
    expect(sale!.formula).toMatch(/03\.12/);
    expect(allocationFormula(sale!.allocations)).toMatch(/1 шт × 800/);
  });

  it("после нового поступления и продажи пересчитывает FIFO, остаток и прибыль", () => {
    let state: StoreState = cloneSeed();
    state = addReceipt(state, {
      date: "2026-12-08",
      newProductName: "Товар В",
      qty: 10,
      unitCost: 100,
    });
    const product = state.products.find((p) => p.name === "Товар В");
    expect(product).toBeDefined();

    const added = tryAddSale(state, {
      date: "2026-12-09",
      marketplace: "ozon",
      productId: product!.id,
      qty: 2,
      unitPrice: 250,
      commission: 20,
      logistics: 10,
      ads: 0,
    });
    expect(added.validation.ok).toBe(true);
    state = added.state;

    const a = computeAnalytics(state, { from: "2026-12-01", to: "2026-12-09" });
    expect(a.kpis.revenue).toBe(6900 + 500);
    expect(a.kpis.cogs).toBe(4000 + 200);
    expect(a.kpis.expenses).toBe(1290 + 30);
    expect(a.kpis.profit).toBe(1610 + 270);
    expect(a.kpis.stockQty).toBe(4 + 8);
    expect(a.kpis.stockValue).toBe(2800 + 800);

    const row = a.byProduct.find((p) => p.productName === "Товар В");
    expect(row).toMatchObject({
      qtySold: 2,
      revenue: 500,
      cogs: 200,
      expenses: 30,
      profit: 270,
      remainingQty: 8,
      remainingValue: 800,
    });
  });

  it("фильтр периода считает FIFO до конца периода, а P&L — только по продажам внутри диапазона", () => {
    const early = computeAnalytics(SEED_STATE, { from: "2026-12-01", to: "2026-12-05" });
    expect(early.kpis.revenue).toBe(3000);
    expect(early.kpis.cogs).toBe(1800);
    expect(early.kpis.expenses).toBe(550);
    expect(early.kpis.profit).toBe(650);
    expect(early.kpis.margin).toBe(21.67);
    expect(early.periodSales).toHaveLength(1);
    expect(early.kpis.stockQty).toBe(7);
    expect(early.kpis.stockValue).toBe(5000);

    const late = computeAnalytics(SEED_STATE, { from: "2026-12-06", to: "2026-12-07" });
    expect(late.periodSales).toHaveLength(2);
    expect(late.kpis.revenue).toBe(3900);
    expect(late.kpis.cogs).toBe(2200);
    expect(late.kpis.expenses).toBe(740);
    expect(late.kpis.profit).toBe(960);
    expect(late.kpis.margin).toBe(24.62);
    expect(late.kpis.stockQty).toBe(4);
    expect(late.kpis.stockValue).toBe(2800);

    const wb = late.periodSales.find((s) => s.sale.id === "s-2");
    expect(wb?.cogs).toBe(1000);
    expect(wb?.formula).toContain("1 000");
  });

  it("блокирует продажу сверх остатка и сообщает доступное количество", () => {
    const available = productAvailable(SEED_STATE, "p-a");
    expect(available).toBe(1);

    const oversell = validateNewSale(SEED_STATE, {
      date: "2026-12-10",
      marketplace: "ozon",
      productId: "p-a",
      qty: 5,
      unitPrice: 1500,
      commission: 0,
      logistics: 0,
      ads: 0,
    });
    expect(oversell.ok).toBe(false);
    expect(oversell.available).toBe(1);
    expect(oversell.message).toMatch(/доступно 1 шт/);
    expect(oversell.message).toMatch(/запрошено 5 шт/);

    const beforeSecondReceipt = validateNewSale(SEED_STATE, {
      date: "2026-12-02",
      marketplace: "wb",
      productId: "p-a",
      qty: 2,
      unitPrice: 1500,
      commission: 0,
      logistics: 0,
      ads: 0,
    });
    expect(beforeSecondReceipt.ok).toBe(false);
    expect(beforeSecondReceipt.available).toBe(1);

    const ok = tryAddSale(SEED_STATE, {
      date: "2026-12-10",
      marketplace: "ozon",
      productId: "p-a",
      qty: 1,
      unitPrice: 1500,
      commission: 0,
      logistics: 0,
      ads: 0,
    });
    expect(ok.validation.ok).toBe(true);
    expect(productAvailable(ok.state, "p-a")).toBe(0);

    const fifo = runFifo(SEED_STATE.receipts, SEED_STATE.sales);
    expect(fifo.shortfall).toBeNull();
  });
});

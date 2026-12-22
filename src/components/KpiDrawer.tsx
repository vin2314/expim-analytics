import { formatDate, formatMoney, formatPct, formatQty } from "../domain/money";
import type { Analytics, KpiKey } from "../domain/types";
import { Drawer } from "./Drawer";
import { MarketplaceMark } from "./MarketplaceMark";

const COPY: Record<KpiKey, { title: string; formula: string }> = {
  revenue: {
    title: "Выручка",
    formula: "Σ (количество × цена продажи) по продажам внутри периода",
  },
  cogs: {
    title: "Себестоимость FIFO",
    formula:
      "Σ стоимости партий, потреблённых продажами периода. Партии списываются хронологически до даты «по».",
  },
  expenses: {
    title: "Расходы маркетплейсов",
    formula: "Σ (комиссия + логистика + реклама) по продажам периода",
  },
  profit: {
    title: "Чистая прибыль",
    formula: "Выручка − себестоимость FIFO − расходы МП",
  },
  inventory: {
    title: "Товарные остатки",
    formula: "Неиспользованные партии на дату конца периода × цена партии",
  },
};

export function KpiDrawer({
  kpi,
  analytics,
  onClose,
}: {
  kpi: KpiKey;
  analytics: Analytics;
  onClose: () => void;
}) {
  const meta = COPY[kpi];
  return (
    <Drawer title={meta.title} subtitle={meta.formula} onClose={onClose}>
      {kpi === "inventory" ? (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Партия</th>
                <th className="num">Осталось</th>
                <th className="num">Стоимость</th>
              </tr>
            </thead>
            <tbody>
              {analytics.lots.map((l) => (
                <tr key={l.lotId} className={l.remainingQty === 0 ? "dim" : undefined}>
                  <td>
                    {l.productName}
                    <div className="note" style={{ margin: 0 }}>
                      {formatDate(l.date)} · было {formatQty(l.originalQty)} × {formatMoney(l.unitCost)}
                    </div>
                  </td>
                  <td className="num">{formatQty(l.remainingQty)}</td>
                  <td className="num">{formatMoney(l.remainingValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="formula">
            Итого {formatQty(analytics.kpis.stockQty)} = {formatMoney(analytics.kpis.stockValue)}
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Операция</th>
                <th className="num">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {analytics.periodSales.map((s) => {
                const amount =
                  kpi === "revenue"
                    ? s.revenue
                    : kpi === "cogs"
                      ? s.cogs
                      : kpi === "expenses"
                        ? s.expenses
                        : s.profit;
                return (
                  <tr key={s.sale.id}>
                    <td>
                      {formatDate(s.sale.date)} · <MarketplaceMark marketplace={s.sale.marketplace} /> ·{" "}
                      {s.productName} · {formatQty(s.sale.qty)}
                      {kpi === "revenue" ? (
                        <div className="formula">
                          {s.sale.qty} × {formatMoney(s.sale.unitPrice)} = {formatMoney(s.revenue)}
                        </div>
                      ) : null}
                      {kpi === "cogs" ? <div className="formula">{s.formula}</div> : null}
                      {kpi === "expenses" ? (
                        <div className="formula">
                          комиссия {formatMoney(s.commission)} + логистика {formatMoney(s.logistics)} +
                          реклама {formatMoney(s.ads)}
                        </div>
                      ) : null}
                      {kpi === "profit" ? (
                        <div className="formula">
                          {formatMoney(s.revenue)} − {formatMoney(s.cogs)} − {formatMoney(s.expenses)} ={" "}
                          {formatMoney(s.profit)} ({formatPct(s.margin)})
                        </div>
                      ) : null}
                    </td>
                    <td className={`num ${amount < 0 ? "neg" : ""}`}>{formatMoney(amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {kpi === "profit" ? (
            <p className="formula">
              {formatMoney(analytics.kpis.revenue)} − {formatMoney(analytics.kpis.cogs)} −{" "}
              {formatMoney(analytics.kpis.expenses)} = {formatMoney(analytics.kpis.profit)} (
              {formatPct(analytics.kpis.margin)})
            </p>
          ) : (
            <p className="formula">
              Итого{" "}
              {formatMoney(
                kpi === "revenue"
                  ? analytics.kpis.revenue
                  : kpi === "cogs"
                    ? analytics.kpis.cogs
                    : analytics.kpis.expenses,
              )}
            </p>
          )}
        </div>
      )}
    </Drawer>
  );
}

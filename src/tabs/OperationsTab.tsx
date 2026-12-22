import { Fragment, useState } from "react";
import { MarketplaceMark } from "../components/MarketplaceMark";
import { sortReceipts } from "../domain/fifo";
import { formatDate, formatMoney, formatPct, formatQty } from "../domain/money";
import { useStore } from "../state/Store";
import type { LotRemaining } from "../domain/types";

export function OperationsTab({
  onAddReceipt,
  onAddSale,
}: {
  onAddReceipt: () => void;
  onAddSale: () => void;
}) {
  const { analytics, state } = useStore();
  const [openSale, setOpenSale] = useState<string | null>("s-1");
  const lotById = new Map(analytics.lots.map((l) => [l.lotId, l]));
  const receiptRows: LotRemaining[] = sortReceipts(state.receipts).map((r) => {
    const existing = lotById.get(r.id);
    if (existing) return existing;
    const productName = state.products.find((p) => p.id === r.productId)?.name ?? r.productId;
    return {
      lotId: r.id,
      productId: r.productId,
      productName,
      date: r.date,
      originalQty: r.qty,
      remainingQty: r.qty,
      unitCost: r.unitCost,
      remainingValue: r.qty * r.unitCost,
    };
  });

  return (
    <section>
      <div className="toolbar">
        <p className="note" style={{ margin: 0, maxWidth: 720 }}>
          Поступления показывают живой остаток партии после FIFO до конца выбранного периода. Нажмите
          продажу — откроется разложение по партиям, расходы и маржа.
        </p>
        <div className="btn-row">
          <button className="btn" type="button" onClick={onAddReceipt}>
            + Поступление
          </button>
          <button className="btn" type="button" onClick={onAddSale}>
            + Продажа
          </button>
        </div>
      </div>

      <div className="grid-2">
        <article className="panel">
          <div className="card-h">
            <h2>Поступления</h2>
            <span>{receiptRows.length} партий</span>
          </div>
          <div className="table-wrap pad">
            <table className="data">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Товар</th>
                  <th className="num">Пришло</th>
                  <th className="num">Осталось</th>
                  <th className="num">Цена</th>
                  <th className="num">Остаток, ₽</th>
                </tr>
              </thead>
              <tbody>
                {receiptRows.map((l) => (
                  <tr key={l.lotId} className={l.remainingQty === 0 ? "dim" : undefined}>
                    <td>{formatDate(l.date)}</td>
                    <td>
                      {l.productName}
                      {l.lotId.length <= 8 ? (
                        <div className="note" style={{ margin: 0 }}>
                          {l.lotId}
                        </div>
                      ) : null}
                    </td>
                    <td className="num">{formatQty(l.originalQty)}</td>
                    <td className="num">{formatQty(l.remainingQty)}</td>
                    <td className="num">{formatMoney(l.unitCost)}</td>
                    <td className="num">{formatMoney(l.remainingValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="card-h">
            <h2>Продажи и расходы</h2>
            <span>нажмите строку для FIFO</span>
          </div>
          <div className="table-wrap pad">
            <table className="data">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Площадка</th>
                  <th>Товар</th>
                  <th className="num">Выручка</th>
                  <th className="num">Прибыль</th>
                </tr>
              </thead>
              <tbody>
                {analytics.sales.map((s) => (
                  <Fragment key={s.sale.id}>
                    <tr
                      className={`interactive ${s.inPeriod ? "" : "dim"}`}
                      onClick={() => setOpenSale(openSale === s.sale.id ? null : s.sale.id)}
                    >
                      <td>{formatDate(s.sale.date)}</td>
                      <td>
                        <MarketplaceMark marketplace={s.sale.marketplace} />
                      </td>
                      <td>
                        {s.productName} · {formatQty(s.sale.qty)}
                        <div className="note" style={{ margin: 0 }}>
                          FIFO: {s.formula}
                        </div>
                      </td>
                      <td className="num">{formatMoney(s.revenue)}</td>
                      <td className={`num ${s.profit < 0 ? "neg" : "pos"}`}>
                        {formatMoney(s.profit)}
                      </td>
                    </tr>
                    {openSale === s.sale.id ? (
                      <tr>
                        <td colSpan={5}>
                          <div className="expand">
                            <strong>FIFO:</strong> {s.formula}
                            <div>
                              Выручка {formatMoney(s.revenue)} − себестоимость {formatMoney(s.cogs)} −
                              расходы {formatMoney(s.expenses)} ={" "}
                              <strong>{formatMoney(s.profit)}</strong> ({formatPct(s.margin)})
                            </div>
                            <div>
                              Комиссия {formatMoney(s.commission)} · логистика {formatMoney(s.logistics)} ·
                              реклама {formatMoney(s.ads)}
                            </div>
                            {!s.inPeriod ? (
                              <div className="note">
                                Продажа вне выбранного периода: в KPI P&L не входит, но партии уже списаны,
                                если дата ≤ конца периода.
                              </div>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  );
}

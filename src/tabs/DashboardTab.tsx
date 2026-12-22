import { ExpenseBars, ProductBars } from "../components/Charts";
import { MarketplaceMark } from "../components/MarketplaceMark";
import { dataBounds } from "../domain/analytics";
import { formatDate, formatMoney, formatPct, formatQty } from "../domain/money";
import { PERIOD_PRESETS } from "../domain/seed";
import { useStore } from "../state/Store";
import type { KpiKey } from "../domain/types";

export function DashboardTab({
  onKpi,
  onAddReceipt,
  onAddSale,
}: {
  onKpi: (key: KpiKey) => void;
  onAddReceipt: () => void;
  onAddSale: () => void;
}) {
  const { analytics, period, setPeriod, dirty, reset, state } = useStore();
  const k = analytics.kpis;

  return (
    <section>
      <div className="toolbar">
        <div>
          <div className="dates">
            <label className="field">
              С
              <input
                type="date"
                value={period.from}
                onChange={(e) => setPeriod({ ...period, from: e.target.value })}
              />
            </label>
            <label className="field">
              По
              <input
                type="date"
                value={period.to}
                onChange={(e) => setPeriod({ ...period, to: e.target.value })}
              />
            </label>
            <div className="presets">
              {PERIOD_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="btn secondary"
                  onClick={() =>
                    setPeriod(
                      p.id === "all" ? dataBounds(state) : { from: p.from, to: p.to },
                    )
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <p className="note" style={{ marginTop: 10 }}>
            FIFO считается по всем операциям до {formatDate(period.to)}. Выручка, расходы и прибыль —
            только по продажам с {formatDate(period.from)} по {formatDate(period.to)}. Нажмите на KPI,
            чтобы увидеть операции и формулы.
          </p>
        </div>
        <div className="btn-row">
          <button className="btn" type="button" onClick={onAddReceipt}>
            + Поступление
          </button>
          <button className="btn" type="button" onClick={onAddSale}>
            + Продажа
          </button>
          <button className="btn secondary" type="button" onClick={reset}>
            {dirty ? "Сбросить к тестовым данным" : "Сбросить данные"}
          </button>
        </div>
      </div>

      <div className="kpis">
        <button className="kpi ink" type="button" onClick={() => onKpi("revenue")}>
          <p className="label">Выручка</p>
          <div className="value">{formatMoney(k.revenue)}</div>
          <p className="hint">{analytics.periodSales.length} продажи в периоде</p>
        </button>
        <button className="kpi" type="button" onClick={() => onKpi("cogs")}>
          <p className="label">Себестоимость</p>
          <div className="value">{formatMoney(k.cogs)}</div>
          <p className="hint">Списание партий по дате прихода</p>
        </button>
        <button className="kpi" type="button" onClick={() => onKpi("expenses")}>
          <p className="label">Расходы МП</p>
          <div className="value">{formatMoney(k.expenses)}</div>
          <p className="hint">
            Ком. {formatMoney(k.commission)} · лог. {formatMoney(k.logistics)} · рекл. {formatMoney(k.ads)}
          </p>
        </button>
        <button className="kpi green" type="button" onClick={() => onKpi("profit")}>
          <p className="label">Чистая прибыль</p>
          <div className="value">{formatMoney(k.profit)}</div>
          <p className="hint">Маржа {formatPct(k.margin)}</p>
        </button>
        <button className="kpi ink" type="button" onClick={() => onKpi("inventory")}>
          <p className="label">В товарных остатках</p>
          <div className="value">{formatMoney(k.stockValue)}</div>
          <p className="hint">{formatQty(k.stockQty)} на {formatDate(period.to)}</p>
        </button>
      </div>

      <div className="grid-2">
        <article className="panel">
          <div className="card-h">
            <h2>Прибыль, выручка и себестоимость</h2>
            <span>по товарам</span>
          </div>
          <ProductBars analytics={analytics} />
        </article>
        <article className="panel">
          <div className="card-h">
            <h2>Расходы и площадки</h2>
            <span>комиссия / логистика / реклама</span>
          </div>
          <ExpenseBars analytics={analytics} />
        </article>
      </div>

      <article className="panel" style={{ marginBottom: 12 }}>
          <div className="card-h">
            <h2>По товарам</h2>
          </div>
          <div className="table-wrap pad">
            <table className="data">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th className="num">Кол-во</th>
                  <th className="num">Выручка</th>
                  <th className="num">FIFO</th>
                  <th className="num">Расходы</th>
                  <th className="num">Прибыль</th>
                  <th className="num">Маржа</th>
                  <th className="num">Остаток</th>
                </tr>
              </thead>
              <tbody>
                {analytics.byProduct.map((p) => (
                  <tr key={p.productId}>
                    <td>{p.productName}</td>
                    <td className="num">{p.qtySold}</td>
                    <td className="num">{formatMoney(p.revenue)}</td>
                    <td className="num">{formatMoney(p.cogs)}</td>
                    <td className="num">{formatMoney(p.expenses)}</td>
                    <td className={`num ${p.profit < 0 ? "neg" : "pos"}`}>{formatMoney(p.profit)}</td>
                    <td className="num">{formatPct(p.margin)}</td>
                    <td className="num">
                      {formatQty(p.remainingQty)}
                      <div className="note" style={{ margin: 0 }}>
                        {formatMoney(p.remainingValue)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      </article>

      <div className="grid-2">
        <article className="panel">
          <div className="card-h">
            <h2>По маркетплейсам</h2>
          </div>
          <div className="table-wrap pad">
            <table className="data">
              <thead>
                <tr>
                  <th>Площадка</th>
                  <th className="num">Выручка</th>
                  <th className="num">FIFO</th>
                  <th className="num">Расходы</th>
                  <th className="num">Прибыль</th>
                  <th className="num">Маржа</th>
                </tr>
              </thead>
              <tbody>
                {analytics.byMarketplace.map((m) => (
                  <tr key={m.marketplace}>
                    <td>
                      <MarketplaceMark marketplace={m.marketplace} short={false} />
                    </td>
                    <td className="num">{formatMoney(m.revenue)}</td>
                    <td className="num">{formatMoney(m.cogs)}</td>
                    <td className="num">{formatMoney(m.expenses)}</td>
                    <td className={`num ${m.profit < 0 ? "neg" : "pos"}`}>{formatMoney(m.profit)}</td>
                    <td className="num">{formatPct(m.margin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="card-h">
            <h2>Остатки FIFO</h2>
            <span>партии</span>
          </div>
          <div className="table-wrap pad">
            <table className="data">
              <thead>
                <tr>
                  <th>Партия</th>
                  <th className="num">Исходно</th>
                  <th className="num">Осталось</th>
                  <th className="num">Цена</th>
                  <th className="num">Стоимость</th>
                </tr>
              </thead>
              <tbody>
                {analytics.lots.map((l) => (
                  <tr key={l.lotId} className={l.remainingQty === 0 ? "dim" : undefined}>
                    <td>
                      {l.productName}
                      <div className="note" style={{ margin: 0 }}>
                        {formatDate(l.date)} · {l.lotId}
                      </div>
                    </td>
                    <td className="num">{l.originalQty}</td>
                    <td className="num">{l.remainingQty}</td>
                    <td className="num">{formatMoney(l.unitCost)}</td>
                    <td className="num">{formatMoney(l.remainingValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  );
}

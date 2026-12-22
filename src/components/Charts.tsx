import { formatMoney, MARKETPLACE_LABEL } from "../domain/money";
import type { Analytics } from "../domain/types";

const COLORS = {
  revenue: "#1c1917",
  cogs: "#b4532a",
  profit: "#0f6b4c",
  commission: "#6b4c9a",
  logistics: "#005bff",
  ads: "#a1006b",
};

export function ProductBars({ analytics }: { analytics: Analytics }) {
  const max = Math.max(
    1,
    ...analytics.byProduct.flatMap((p) => [p.revenue, p.cogs, p.profit]),
  );
  return (
    <div>
      <div className="legend">
        <span>
          <i className="swatch" style={{ background: COLORS.revenue }} />
          Выручка
        </span>
        <span>
          <i className="swatch" style={{ background: COLORS.cogs }} />
          Себестоимость
        </span>
        <span>
          <i className="swatch" style={{ background: COLORS.profit }} />
          Прибыль
        </span>
      </div>
      <div className="group-bars">
        {analytics.byProduct.map((p) => (
          <div className="group" key={p.productId}>
            <strong>{p.productName}</strong>
            <div className="cols">
              {(
                [
                  ["Выручка", p.revenue, COLORS.revenue],
                  ["FIFO", p.cogs, COLORS.cogs],
                  ["Прибыль", p.profit, COLORS.profit],
                ] as const
              ).map(([label, value, color]) => (
                <div className="col" key={label}>
                  <div
                    className="stem"
                    style={{
                      height: `${Math.max(4, (Math.abs(value) / max) * 120)}px`,
                      background: value < 0 ? "#b42318" : color,
                    }}
                    title={`${label}: ${formatMoney(value)}`}
                  />
                  <span>
                    {label}
                    <br />
                    {formatMoney(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExpenseBars({ analytics }: { analytics: Analytics }) {
  const items = [
    { label: "Комиссия", value: analytics.kpis.commission, color: COLORS.commission },
    { label: "Логистика", value: analytics.kpis.logistics, color: COLORS.logistics },
    { label: "Реклама", value: analytics.kpis.ads, color: COLORS.ads },
  ];
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="charts">
      {items.map((i) => (
        <div className="bar-row" key={i.label}>
          <span>{i.label}</span>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: `${(i.value / max) * 100}%`, background: i.color }}
            />
          </div>
          <span className="num">{formatMoney(i.value)}</span>
        </div>
      ))}
      <div className="mp-compare" style={{ padding: "8px 0 0" }}>
        {analytics.byMarketplace.map((m) => (
          <div className="mp-card" key={m.marketplace}>
            <h3>
              <span className={`dot ${m.marketplace}`} style={{ display: "inline-block", marginRight: 8 }} />
              {MARKETPLACE_LABEL[m.marketplace]}
            </h3>
            <div className="statline">
              <span>Выручка</span>
              <strong>{formatMoney(m.revenue)}</strong>
            </div>
            <div className="statline">
              <span>Расходы МП</span>
              <strong>{formatMoney(m.expenses)}</strong>
            </div>
            <div className="statline">
              <span>Прибыль</span>
              <strong className={m.profit >= 0 ? "pos" : "neg"}>{formatMoney(m.profit)}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import schemaSql from "../../sql/schema.sql?raw";
import reportsSql from "../../sql/reports.sql?raw";
import { ArchitectureDiagram } from "../components/ArchitectureDiagram";
import { SqlBlock } from "../components/SqlBlock";

export function ArchitectureTab() {
  return (
    <section>
      <article className="panel" style={{ marginBottom: 12 }}>
        <div className="card-h">
          <h2>Архитектура ядра</h2>
          <span>задание №1</span>
        </div>
        <p className="note" style={{ padding: "0 16px" }}>
          Источники (Ozon, Wildberries, закупки) → идемпотентный staging → PostgreSQL с неизменяемыми
          партиями и журналом FIFO → витрины и executive UI. Новые модули подключаются к шине событий,
          а не к чужим таблицам.
        </p>
        <ArchitectureDiagram />
      </article>

      <article className="panel" style={{ marginBottom: 12 }}>
        <div className="card-h">
          <h2>Сущности и решения</h2>
        </div>
        <div className="pad" style={{ padding: "0 16px 16px" }}>
          <ul>
            <li>
              <strong>products</strong> — внутренний SKU. На площадках у него разные идентификаторы через{" "}
              <strong>marketplace_listings</strong>.
            </li>
            <li>
              <strong>inventory_lots</strong> неизменяемы: поступление фиксирует qty и unit_cost. Корректировки
              — сторно-партиями.
            </li>
            <li>
              <strong>fifo_allocations</strong> — журнал «какая продажа съела какую партию». Это источник
              себестоимости и drill-down в UI.
            </li>
            <li>
              <strong>raw_marketplace_events</strong> версионируются. Правка задним числом = новая version +
              сдвиг <strong>recalculation_watermarks</strong>, а не UPDATE факта.
            </li>
            <li>
              Расширение: склад, закупки, автоматизация и агенты подписываются на{" "}
              <code>lot.received</code> / <code>sale.posted</code> / <code>fifo.recomputed</code>.
            </li>
          </ul>
          <p className="note">
            Правило периода: FIFO всегда до даты «по»; P&L — только продажи внутри диапазона; остатки — на
            конец периода. Иначе продажа 06.12 получит неверную себестоимость, если 05.12 вырезать из
            истории партий.
          </p>
        </div>
      </article>

      <article className="panel">
        <div className="card-h">
          <h2>SQL ядра и отчётов</h2>
          <span>schema.sql · reports.sql</span>
        </div>
        <SqlBlock title="sql/schema.sql — DDL и тестовый набор EXPIM" sql={schemaSql} />
        <SqlBlock title="sql/reports.sql — P&L, FIFO, проверка эталона" sql={reportsSql} />
      </article>
    </section>
  );
}

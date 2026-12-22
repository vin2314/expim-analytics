export function ArchitectureDiagram() {
  return (
    <div className="arch">
      <div className="arch-row">
        <div className="arch-box">
          <strong>Ozon Seller API</strong>
          <span>отгрузки, транзакции, реклама, FBO-остатки</span>
        </div>
        <div className="arch-box">
          <strong>Wildberries API</strong>
          <span>поставки, реализации, srid, реклама</span>
        </div>
        <div className="arch-box">
          <strong>Закупки</strong>
          <span>накладные → неизменяемые партии</span>
        </div>
        <div className="arch-box">
          <strong>Карантин SKU</strong>
          <span>неизвестный артикул не ломает FIFO</span>
        </div>
      </div>
      <div className="arrow">↓ слой приёма · идемпотентный staging</div>
      <div className="arch-row">
        <div className="arch-box">
          <strong>raw_marketplace_events</strong>
          <span>версионирование, payload hash, event_uid</span>
        </div>
        <div className="arch-box">
          <strong>marketplace_listings</strong>
          <span>внутренний SKU ↔ offer_id / nm_id</span>
        </div>
        <div className="arch-box core">
          <strong>PostgreSQL · ядро домена + FIFO ledger</strong>
          <span>
            products · inventory_lots · sales · sale_expenses · fifo_allocations ·
            recalculation_watermarks
          </span>
        </div>
      </div>
      <div className="arrow">↓ витрины и шина событий</div>
      <div className="arch-row">
        <div className="arch-box">
          <strong>mart_pnl_daily</strong>
          <span>выручка, FIFO COGS, расходы, маржа</span>
        </div>
        <div className="arch-box">
          <strong>mart_stock_fifo</strong>
          <span>остаток партий и оценка запаса</span>
        </div>
        <div className="arch-box">
          <strong>Event bus</strong>
          <span>lot.received · sale.posted · fifo.recomputed</span>
        </div>
        <div className="arch-box">
          <strong>Executive UI</strong>
          <span>утренний дашборд, drill-down формул</span>
        </div>
      </div>
      <div className="arrow">→ будущие модули на той же шине, без UPDATE чужих таблиц</div>
      <div className="arch-row">
        <div className="arch-box">
          <strong>Склад</strong>
          <span>FBO/FBS, ячейки, хранение</span>
        </div>
        <div className="arch-box">
          <strong>Закупки</strong>
          <span>точка перезаказа, поставщики</span>
        </div>
        <div className="arch-box">
          <strong>Автоматизация</strong>
          <span>правила маржи и остатка</span>
        </div>
        <div className="arch-box">
          <strong>ИИ-агенты</strong>
          <span>читают витрины, пишут в очередь задач</span>
        </div>
      </div>
    </div>
  );
}

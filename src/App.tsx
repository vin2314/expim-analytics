import { useState } from "react";
import { ReceiptForm, SaleForm } from "./components/Forms";
import { KpiDrawer } from "./components/KpiDrawer";
import { FULL_PERIOD } from "./domain/seed";
import { formatDate } from "./domain/money";
import { useStore } from "./state/Store";
import { AnswersTab } from "./tabs/AnswersTab";
import { ArchitectureTab } from "./tabs/ArchitectureTab";
import { DashboardTab } from "./tabs/DashboardTab";
import { OperationsTab } from "./tabs/OperationsTab";
import type { KpiKey, TabId } from "./domain/types";

const TABS: { id: TabId; label: string }[] = [
  { id: "dashboard", label: "Дашборд" },
  { id: "operations", label: "Операции и FIFO" },
  { id: "architecture", label: "Архитектура и БД" },
  { id: "answers", label: "Эксплуатация и ответы" },
];

export default function App() {
  const { dirty, period, analytics } = useStore();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [saleOpen, setSaleOpen] = useState(false);
  const [kpi, setKpi] = useState<KpiKey | null>(null);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="mark" aria-hidden>
            E
          </div>
          <div>
            <h1>EXPIM</h1>
            <p>Управленческая аналитика · Ozon и Wildberries</p>
          </div>
        </div>
        <div className="chips">
          <span className="chip">
            Период {formatDate(period.from)} — {formatDate(period.to)}
          </span>
          <span className="chip">FIFO · эталон {formatDate(FULL_PERIOD.from)}–{formatDate(FULL_PERIOD.to)}</span>
          {dirty ? <span className="chip warn">Изменённые данные</span> : <span className="chip">Тестовый набор</span>}
        </div>
      </header>

      <nav className="tabs" role="tablist" aria-label="Разделы">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "dashboard" ? (
        <DashboardTab
          onKpi={setKpi}
          onAddReceipt={() => setReceiptOpen(true)}
          onAddSale={() => setSaleOpen(true)}
        />
      ) : null}
      {tab === "operations" ? (
        <OperationsTab onAddReceipt={() => setReceiptOpen(true)} onAddSale={() => setSaleOpen(true)} />
      ) : null}
      {tab === "architecture" ? <ArchitectureTab /> : null}
      {tab === "answers" ? <AnswersTab /> : null}

      <p className="footer">
        Прототип внутренней системы EXPIM. Движок FIFO и P&L считаются в браузере, схема ядра — в{" "}
        <code>sql/</code>. Добавленные операции сохраняются в localStorage этого браузера.
      </p>

      {receiptOpen ? <ReceiptForm onClose={() => setReceiptOpen(false)} /> : null}
      {saleOpen ? <SaleForm onClose={() => setSaleOpen(false)} /> : null}
      {kpi ? <KpiDrawer kpi={kpi} analytics={analytics} onClose={() => setKpi(null)} /> : null}
    </div>
  );
}

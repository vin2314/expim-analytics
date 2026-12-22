import { useMemo, useState, type FormEvent } from "react";
import { productAvailable } from "../domain/fifo";
import { formatQty } from "../domain/money";
import { useStore } from "../state/Store";
import { Modal } from "./Drawer";

function num(v: string): number {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

export function ReceiptForm({ onClose }: { onClose: () => void }) {
  const { state, addReceiptEntry } = useStore();
  const [date, setDate] = useState("2026-12-08");
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [useNew, setUseNew] = useState(false);
  const [qty, setQty] = useState("1");
  const [cost, setCost] = useState("1000");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = num(qty);
    const c = num(cost);
    if (!date) return setError("Укажите дату поступления.");
    if (useNew && !newName.trim()) return setError("Введите название нового товара.");
    if (!useNew && !productId) return setError("Выберите товар.");
    if (!Number.isInteger(q) || q <= 0) return setError("Количество — целое число больше нуля.");
    if (!Number.isFinite(c) || c < 0) return setError("Цена закупки не может быть отрицательной.");
    addReceiptEntry({
      date,
      productId: useNew ? undefined : productId,
      newProductName: useNew ? newName : undefined,
      qty: q,
      unitCost: c,
    });
    onClose();
  }

  return (
    <Modal title="Новое поступление" onClose={onClose}>
      <p className="note">Партия фиксируется по FIFO и сразу попадает в остатки.</p>
      <form className="form-grid" onSubmit={onSubmit}>
        <label className="field" htmlFor="receipt-date">
          Дата
          <input id="receipt-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="field" htmlFor="receipt-product">
          Товар
          <select
            id="receipt-product"
            value={useNew ? "__new__" : productId}
            onChange={(e) => {
              if (e.target.value === "__new__") setUseNew(true);
              else {
                setUseNew(false);
                setProductId(e.target.value);
              }
            }}
          >
            {state.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value="__new__">+ Новый товар</option>
          </select>
        </label>
        {useNew ? (
          <label className="field" htmlFor="receipt-name">
            Название
            <input id="receipt-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Товар В" />
          </label>
        ) : null}
        <label className="field" htmlFor="receipt-qty">
          Количество, шт
          <input id="receipt-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>
        <label className="field" htmlFor="receipt-cost">
          Цена закупки, ₽
          <input id="receipt-cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
        </label>
        {error ? <div className="err">{error}</div> : null}
        <div className="btn-row">
          <button className="btn" type="submit">
            Добавить партию
          </button>
          <button className="btn secondary" type="button" onClick={onClose}>
            Отмена
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function SaleForm({ onClose }: { onClose: () => void }) {
  const { state, addSaleEntry } = useStore();
  const [date, setDate] = useState("2026-12-08");
  const [marketplace, setMarketplace] = useState<"ozon" | "wb">("ozon");
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("1500");
  const [commission, setCommission] = useState("0");
  const [logistics, setLogistics] = useState("0");
  const [ads, setAds] = useState("0");
  const [error, setError] = useState<string | null>(null);

  const available = useMemo(
    () => (productId ? productAvailable(state, productId, date) : 0),
    [state, productId, date],
  );

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = num(qty);
    const p = num(price);
    const c = num(commission);
    const l = num(logistics);
    const a = num(ads);
    if (!date) return setError("Укажите дату продажи.");
    if (!productId) return setError("Выберите товар.");
    if (!Number.isInteger(q) || q <= 0) return setError("Количество — целое число больше нуля.");
    if (!Number.isFinite(p) || p < 0) return setError("Цена продажи не может быть отрицательной.");
    if ([c, l, a].some((n) => !Number.isFinite(n) || n < 0)) {
      return setError("Расходы не могут быть отрицательными.");
    }
    const validation = addSaleEntry({
      date,
      marketplace,
      productId,
      qty: q,
      unitPrice: p,
      commission: c,
      logistics: l,
      ads: a,
    });
    if (!validation.ok) {
      setError(validation.message ?? "Недостаточно остатка.");
      return;
    }
    onClose();
  }

  return (
    <Modal title="Новая продажа" onClose={onClose}>
      <p className="note">
        На {date.split("-").reverse().join(".")} по выбранному товару доступно {formatQty(available)}.
        Продажа сверх остатка будет отклонена.
      </p>
      <form className="form-grid" onSubmit={onSubmit}>
        <label className="field" htmlFor="sale-date">
          Дата
          <input id="sale-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="field" htmlFor="sale-mp">
          Площадка
          <select id="sale-mp" value={marketplace} onChange={(e) => setMarketplace(e.target.value as "ozon" | "wb")}>
            <option value="ozon">Ozon</option>
            <option value="wb">Wildberries</option>
          </select>
        </label>
        <label className="field" htmlFor="sale-product">
          Товар
          <select id="sale-product" value={productId} onChange={(e) => setProductId(e.target.value)}>
            {state.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field" htmlFor="sale-qty">
          Количество, шт
          <input id="sale-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>
        <label className="field" htmlFor="sale-price">
          Цена продажи, ₽
          <input id="sale-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="field" htmlFor="sale-commission">
          Комиссия, ₽
          <input id="sale-commission" inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} />
        </label>
        <label className="field" htmlFor="sale-logistics">
          Логистика, ₽
          <input id="sale-logistics" inputMode="decimal" value={logistics} onChange={(e) => setLogistics(e.target.value)} />
        </label>
        <label className="field" htmlFor="sale-ads">
          Реклама, ₽
          <input id="sale-ads" inputMode="decimal" value={ads} onChange={(e) => setAds(e.target.value)} />
        </label>
        {error ? <div className="err">{error}</div> : null}
        <div className="btn-row">
          <button className="btn" type="submit">
            Провести продажу
          </button>
          <button className="btn secondary" type="button" onClick={onClose}>
            Отмена
          </button>
        </div>
      </form>
    </Modal>
  );
}

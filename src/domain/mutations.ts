import { validateNewSale } from "./fifo";
import { nextId, slugifyProduct } from "./storage";
import type { NewReceiptInput, NewSaleInput, SaleValidation, StoreState } from "./types";

export function addReceipt(state: StoreState, input: NewReceiptInput): StoreState {
  let products = state.products;
  let productId = input.productId;

  if (input.newProductName?.trim()) {
    const name = input.newProductName.trim();
    const existing = products.find(
      (p) => p.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      productId = existing.id;
    } else {
      productId = slugifyProduct(name);
      products = [...products, { id: productId, name }];
    }
  }

  if (!productId) {
    throw new Error("Не выбран товар");
  }

  const receipt = {
    id: nextId("r"),
    date: input.date,
    productId,
    qty: input.qty,
    unitCost: input.unitCost,
  };

  return {
    products,
    receipts: [...state.receipts, receipt],
    sales: state.sales,
  };
}

export function tryAddSale(
  state: StoreState,
  input: NewSaleInput,
): { state: StoreState; validation: SaleValidation } {
  const draft = {
    date: input.date,
    marketplace: input.marketplace,
    productId: input.productId,
    qty: input.qty,
    unitPrice: input.unitPrice,
    commission: input.commission,
    logistics: input.logistics,
    ads: input.ads,
  };
  const validation = validateNewSale(state, draft);
  if (!validation.ok) return { state, validation };

  const sale = { ...draft, id: nextId("s") };
  return {
    state: {
      products: state.products,
      receipts: state.receipts,
      sales: [...state.sales, sale],
    },
    validation,
  };
}

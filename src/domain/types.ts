export type Marketplace = "ozon" | "wb";

export type TabId = "dashboard" | "operations" | "architecture" | "answers";

export type KpiKey =
  | "revenue"
  | "cogs"
  | "expenses"
  | "profit"
  | "inventory";

export interface Product {
  id: string;
  name: string;
}

export interface Receipt {
  id: string;
  date: string;
  productId: string;
  qty: number;
  unitCost: number;
}

export interface Sale {
  id: string;
  date: string;
  marketplace: Marketplace;
  productId: string;
  qty: number;
  unitPrice: number;
  commission: number;
  logistics: number;
  ads: number;
}

export interface StoreState {
  products: Product[];
  receipts: Receipt[];
  sales: Sale[];
}

export interface Period {
  from: string;
  to: string;
}

export interface FifoSlice {
  lotId: string;
  receiptDate: string;
  qty: number;
  unitCost: number;
  cost: number;
}

export interface SaleComputation {
  sale: Sale;
  productName: string;
  revenue: number;
  cogs: number;
  expenses: number;
  commission: number;
  logistics: number;
  ads: number;
  profit: number;
  margin: number;
  allocations: FifoSlice[];
  formula: string;
  inPeriod: boolean;
}

export interface LotRemaining {
  lotId: string;
  productId: string;
  productName: string;
  date: string;
  originalQty: number;
  remainingQty: number;
  unitCost: number;
  remainingValue: number;
}

export interface ProductRow {
  productId: string;
  productName: string;
  qtySold: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  margin: number;
  remainingQty: number;
  remainingValue: number;
}

export interface MarketplaceRow {
  marketplace: Marketplace;
  qtySold: number;
  revenue: number;
  cogs: number;
  expenses: number;
  commission: number;
  logistics: number;
  ads: number;
  profit: number;
  margin: number;
}

export interface Kpis {
  revenue: number;
  cogs: number;
  expenses: number;
  commission: number;
  logistics: number;
  ads: number;
  profit: number;
  margin: number;
  stockQty: number;
  stockValue: number;
}

export interface Analytics {
  period: Period;
  kpis: Kpis;
  sales: SaleComputation[];
  periodSales: SaleComputation[];
  lots: LotRemaining[];
  byProduct: ProductRow[];
  byMarketplace: MarketplaceRow[];
}

export interface SaleValidation {
  ok: boolean;
  available: number;
  message?: string;
}

export interface NewReceiptInput {
  date: string;
  productId?: string;
  newProductName?: string;
  qty: number;
  unitCost: number;
}

export interface NewSaleInput {
  date: string;
  marketplace: Marketplace;
  productId: string;
  qty: number;
  unitPrice: number;
  commission: number;
  logistics: number;
  ads: number;
}

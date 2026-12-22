import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { computeAnalytics, dataBounds } from "../domain/analytics";
import { addReceipt, tryAddSale } from "../domain/mutations";
import { FULL_PERIOD, SEED_STATE } from "../domain/seed";
import { clearStoredState, loadState, saveState } from "../domain/storage";
import type {
  Analytics,
  NewReceiptInput,
  NewSaleInput,
  Period,
  SaleValidation,
  StoreState,
} from "../domain/types";

interface StoreValue {
  state: StoreState;
  period: Period;
  setPeriod: (p: Period) => void;
  analytics: Analytics;
  dirty: boolean;
  addReceiptEntry: (input: NewReceiptInput) => void;
  addSaleEntry: (input: NewSaleInput) => SaleValidation;
  reset: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(() => loadState());
  const [period, setPeriod] = useState<Period>(() => dataBounds(loadState()));

  const persist = useCallback((next: StoreState) => {
    setState(next);
    saveState(next);
  }, []);

  const analytics = useMemo(() => computeAnalytics(state, period), [state, period]);
  const dirty = useMemo(() => JSON.stringify(state) !== JSON.stringify(SEED_STATE), [state]);

  const includeDate = useCallback((date: string) => {
    setPeriod((p) => ({
      from: date < p.from ? date : p.from,
      to: date > p.to ? date : p.to,
    }));
  }, []);

  const addReceiptEntry = useCallback(
    (input: NewReceiptInput) => {
      persist(addReceipt(state, input));
      includeDate(input.date);
    },
    [persist, state, includeDate],
  );

  const addSaleEntry = useCallback(
    (input: NewSaleInput): SaleValidation => {
      const result = tryAddSale(state, input);
      if (result.validation.ok) {
        persist(result.state);
        includeDate(input.date);
      }
      return result.validation;
    },
    [persist, state, includeDate],
  );

  const reset = useCallback(() => {
    clearStoredState();
    persist(structuredClone(SEED_STATE));
    setPeriod({ ...FULL_PERIOD });
  }, [persist]);

  const value = useMemo(
    () => ({
      state,
      period,
      setPeriod,
      analytics,
      dirty,
      addReceiptEntry,
      addSaleEntry,
      reset,
    }),
    [state, period, analytics, dirty, addReceiptEntry, addSaleEntry, reset],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

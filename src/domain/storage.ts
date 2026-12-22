import { cloneSeed } from "./seed";
import type { StoreState } from "./types";

export const STORAGE_KEY = "expim.analytics.v1";

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isState(v: unknown): v is StoreState {
  if (!isObject(v)) return false;
  return Array.isArray(v.products) && Array.isArray(v.receipts) && Array.isArray(v.sales);
}

export function loadState(): StoreState {
  if (typeof localStorage === "undefined") return cloneSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    const parsed: unknown = JSON.parse(raw);
    if (!isState(parsed)) return cloneSeed();
    return parsed;
  } catch {
    return cloneSeed();
  }
}

export function saveState(state: StoreState): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearStoredState(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function nextId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function slugifyProduct(name: string): string {
  const trimmed = name.trim().toLowerCase();
  const slug = trimmed.replace(/\s+/g, "-").replace(/[^a-z0-9а-яё-]/gi, "");
  return `p-${slug || nextId("p")}`;
}

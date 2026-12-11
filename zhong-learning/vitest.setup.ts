/// <reference types="@testing-library/jest-dom" />
import "@testing-library/jest-dom";

const store: Record<string, string> = {};
globalThis.localStorage = {
  get length() {
    return Object.keys(store).length;
  },
  getItem: (key: string) => (key in store ? store[key] : null),
  setItem: (key: string, value: string) => {
    store[key] = String(value);
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    Object.keys(store).forEach((key) => delete store[key]);
  },
  key: (index: number) => Object.keys(store)[index] ?? null,
} as Storage;

// Prevent unhandled rejections from unmocked fetch calls in components.
Object.defineProperty(globalThis, "fetch", {
  value: vi.fn().mockResolvedValue({ json: async () => [] } as any),
  writable: true,
  configurable: true,
});

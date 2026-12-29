import { describe, expect, it, vi } from "vitest";
import { amountOf } from "./dealImport";
vi.mock("cloudflare:workers", () => ({ env: {} }));

describe("amountOf", () => {
  it.each([
    ["12500", 12500],
    ["$12,500.00", 12500],
    ["12500 EUR", 12500],
    ["€ 99.50", 99.5],
  ])("reads %s", (raw, expected) => {
    expect(amountOf(raw)).toBe(expected);
  });

  it.each(["1.234,56", "12.500,00 €", "50k", "$1.2M", "12 500,50", "1.234"])(
    "rejects %s",
    (raw) => {
      expect(() => amountOf(raw)).toThrow("is not an amount");
    },
  );
});
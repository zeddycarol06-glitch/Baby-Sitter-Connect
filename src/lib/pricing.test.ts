import { describe, expect, it } from "vitest";
import { calculatePrice } from "@/lib/pricing";

describe("calculatePrice", () => {
  it("charges the parent only the subtotal plus the service fee", () => {
    const price = calculatePrice(22, "18:00", "22:00");

    expect(price.hours).toBe(4);
    expect(price.subtotal).toBe(88);
    expect(price.serviceFee).toBe(7.04);
    expect(price.total).toBe(95.04);
  });

  it("deducts sitter commission from earnings without increasing the parent total", () => {
    const price = calculatePrice(22, "18:00", "22:00");

    expect(price.commission).toBe(13.2);
    expect(price.sitterEarnings).toBe(74.8);
    expect(price.total).toBe(price.subtotal + price.serviceFee);
  });

  it("supports custom platform rates", () => {
    const price = calculatePrice(22, "18:00", "22:00", 0.1, 0.2);

    expect(price.serviceFee).toBe(8.8);
    expect(price.total).toBe(96.8);
    expect(price.commission).toBe(17.6);
    expect(price.sitterEarnings).toBe(70.4);
  });

  it("rounds money to two decimal places", () => {
    const price = calculatePrice(19.99, "18:00", "21:00");

    expect(price.subtotal).toBe(59.97);
    expect(price.serviceFee).toBe(4.8);
    expect(price.total).toBe(64.77);
    expect(price.commission).toBe(9);
    expect(price.sitterEarnings).toBe(50.97);
  });
});

import { describe, expect, it } from "vitest";

import {
  attributesToCustomFields,
  customFieldsToAttributes,
  DEMO_CROPS,
  getInventorySummary,
  normalizeIndianMobile,
  validateCropBasics,
} from "@/lib/crops";

describe("crop inventory helpers", () => {
  it("preserves dynamic text, number, false, and zero custom values", () => {
    const attributes = customFieldsToAttributes([
      { key: "Moisture %", value: "11.5", kind: "number" },
      { key: "Organic certified", value: "false", kind: "boolean" },
      { key: "Bag count", value: "0", kind: "number" },
      { key: "Lot number", value: "MP-2026-098", kind: "text" },
      { key: "", value: "ignored", kind: "text" },
    ]);

    expect(attributes).toEqual({
      "Moisture %": 11.5,
      "Organic certified": false,
      "Bag count": 0,
      "Lot number": "MP-2026-098",
    });
  });

  it("restores custom field types from saved values", () => {
    expect(
      attributesToCustomFields({ Moisture: 11.5, Certified: true, "Lot number": "MP-2026-098" }),
    ).toEqual([
      { key: "Moisture", value: "11.5", kind: "number" },
      { key: "Certified", value: "true", kind: "boolean" },
      { key: "Lot number", value: "MP-2026-098", kind: "text" },
    ]);
  });

  it("normalizes ten-digit Indian mobile numbers for phone sign-in", () => {
    expect(normalizeIndianMobile("9876543210")).toBe("+919876543210");
  });

  it("requires a crop name before saving a record", () => {
    expect(validateCropBasics(" ", 1)).toBe("Enter a crop name.");
  });

  it("rejects zero or negative harvest quantities", () => {
    expect(validateCropBasics("Wheat", 0)).toBe("Enter a quantity greater than zero.");
  });

  it("summarizes the four supplied example crop records", () => {
    expect(getInventorySummary(DEMO_CROPS)).toEqual({
      count: 4,
      totalQuantity: 205,
      listedQuantity: 0,
      estimatedValue: 817150,
    });
  });
});
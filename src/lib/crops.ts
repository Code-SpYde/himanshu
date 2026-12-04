import type { Tables } from "@/integrations/types";

export const CROP_SEASONS = ["Kharif", "Rabi", "Zaid"] as const;
export const QUALITY_GRADES = [
  "Grade A (Premium)",
  "Grade B (Standard)",
  "Grade C (Fair)",
  "Ungraded",
] as const;
export const STORAGE_STATUSES = [
  "On Farm",
  "Government Warehouse",
  "Cold Storage",
  "Listed for Sale",
] as const;

export type CropSeason = (typeof CROP_SEASONS)[number];
export type QualityGrade = (typeof QUALITY_GRADES)[number];
export type StorageStatus = (typeof STORAGE_STATUSES)[number];
export type CustomFieldKind = "text" | "number" | "boolean";
export type CustomAttributeValue = string | number | boolean;
export type CustomAttributes = Record<string, CustomAttributeValue>;

export type CropRecord = Omit<Tables<"crop_records">, "custom_attributes"> & {
  custom_attributes: CustomAttributes;
};

export type CustomFieldEntry = {
  key: string;
  value: string;
  kind: CustomFieldKind;
};

export type CropFormValues = {
  crop_name: string;
  variety: string;
  season: CropSeason;
  sowing_date: string;
  harvest_date: string;
  quantity_quintals: number;
  quality_grade: QualityGrade;
  storage_status: StorageStatus;
  expected_price_per_quintal: number | null;
  custom_attributes: CustomAttributes;
};

export const EMPTY_CROP_FORM: CropFormValues = {
  crop_name: "",
  variety: "",
  season: "Rabi",
  sowing_date: "",
  harvest_date: "",
  quantity_quintals: 0,
  quality_grade: "Ungraded",
  storage_status: "On Farm",
  expected_price_per_quintal: null,
  custom_attributes: {},
};

export const DEMO_CROPS: CropRecord[] = [
  {
    id: "demo-wheat",
    farmer_id: "demo-farmer",
    crop_name: "Wheat",
    variety: "Sharbati",
    season: "Rabi",
    sowing_date: "2025-11-18",
    harvest_date: "2026-03-29",
    quantity_quintals: 84,
    quality_grade: "Grade A (Premium)",
    storage_status: "Government Warehouse",
    expected_price_per_quintal: 2425,
    custom_attributes: {
      "Moisture %": 11.5,
      "Bag count": 85,
      "Lot number": "MP-2026-098",
    },
    created_at: "2026-04-04T08:30:00.000Z",
    updated_at: "2026-04-04T08:30:00.000Z",
  },
  {
    id: "demo-soybean",
    farmer_id: "demo-farmer",
    crop_name: "Soybean",
    variety: "JS 9560",
    season: "Kharif",
    sowing_date: "2026-06-20",
    harvest_date: "2026-10-12",
    quantity_quintals: 42,
    quality_grade: "Grade B (Standard)",
    storage_status: "On Farm",
    expected_price_per_quintal: 4300,
    custom_attributes: {
      "Seed treatment": "Trichoderma",
      "Bag count": 42,
    },
    created_at: "2026-10-14T06:45:00.000Z",
    updated_at: "2026-10-14T06:45:00.000Z",
  },
  {
    id: "demo-mustard",
    farmer_id: "demo-farmer",
    crop_name: "Mustard",
    variety: "Pusa Bold",
    season: "Rabi",
    sowing_date: "2025-11-02",
    harvest_date: "2026-03-11",
    quantity_quintals: 25,
    quality_grade: "Grade A (Premium)",
    storage_status: "On Farm",
    expected_price_per_quintal: 5650,
    custom_attributes: {
      "Moisture %": 8.4,
      "Treatment history": "Neem oil",
    },
    created_at: "2026-03-13T10:15:00.000Z",
    updated_at: "2026-03-13T10:15:00.000Z",
  },
  {
    id: "demo-gram",
    farmer_id: "demo-farmer",
    crop_name: "Chickpea",
    variety: "JG 14",
    season: "Rabi",
    sowing_date: "2025-11-22",
    harvest_date: "2026-03-25",
    quantity_quintals: 54,
    quality_grade: "Grade B (Standard)",
    storage_status: "Cold Storage",
    expected_price_per_quintal: 5400,
    custom_attributes: {
      "Lot number": "MP-2026-041",
      "Bag count": 54,
    },
    created_at: "2026-03-27T09:00:00.000Z",
    updated_at: "2026-03-27T09:00:00.000Z",
  },
];

export function normalizeIndianMobile(value: string): string {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return `+${digits}`;
}

export function customFieldsToAttributes(fields: CustomFieldEntry[]): CustomAttributes {
  return fields.reduce<CustomAttributes>((attributes, field) => {
    const key = field.key.trim();
    const value = field.value.trim();
    if (!key || !value) return attributes;

    if (field.kind === "number") {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) attributes[key] = numericValue;
      return attributes;
    }

    if (field.kind === "boolean") {
      attributes[key] = value === "true";
      return attributes;
    }

    attributes[key] = value;
    return attributes;
  }, {});
}

export function attributesToCustomFields(attributes: CustomAttributes): CustomFieldEntry[] {
  return Object.entries(attributes).map(([key, value]) => ({
    key,
    value: String(value),
    kind: typeof value === "number" ? "number" : typeof value === "boolean" ? "boolean" : "text",
  }));
}

export function mapCropRow(row: Tables<"crop_records">): CropRecord {
  const customAttributes: CustomAttributes = {};
  const rawAttributes = row.custom_attributes;

  if (rawAttributes && typeof rawAttributes === "object" && !Array.isArray(rawAttributes)) {
    for (const [key, value] of Object.entries(rawAttributes)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        customAttributes[key] = value;
      }
    }
  }

  return { ...row, custom_attributes: customAttributes };
}

export function getInventorySummary(crops: CropRecord[]) {
  return crops.reduce(
    (summary, crop) => {
      summary.count += 1;
      summary.totalQuantity += crop.quantity_quintals;
      if (crop.storage_status === "Listed for Sale") summary.listedQuantity += crop.quantity_quintals;
      if (crop.expected_price_per_quintal != null) {
        summary.estimatedValue += crop.quantity_quintals * crop.expected_price_per_quintal;
      }
      return summary;
    },
    { count: 0, totalQuantity: 0, listedQuantity: 0, estimatedValue: 0 },
  );
}

export function validateCropBasics(cropName: string, quantityQuintals: number): string | null {
  if (!cropName.trim()) return "Enter a crop name.";
  if (!Number.isFinite(quantityQuintals) || quantityQuintals <= 0) {
    return "Enter a quantity greater than zero.";
  }
  return null;
}

export function formatIndianNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits }).format(value);
}

export function formatIndianRupees(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCropDate(value: string | null): string {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  if (!year || !month || !day) return "—";
  return `${day}/${month}/${year}`;
}

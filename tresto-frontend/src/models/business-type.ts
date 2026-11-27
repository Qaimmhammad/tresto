// Keep in sync with iq_menu_backend/app/Enums/BusinessType.php
export const BUSINESS_TYPES = [
    "restaurant",
    "cafe",
    "bakery",
    "dessert_shop",
    "juice_ice_cream_shop",
    "cloud_kitchen",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const DEFAULT_BUSINESS_TYPE: BusinessType = "restaurant";

export const BUSINESS_TYPE_LABELS: Record<BusinessType, { ar: string; en: string }> = {
    restaurant: { ar: "مطعم", en: "Restaurant" },
    cafe: { ar: "مقهى", en: "Cafe" },
    bakery: { ar: "مخبز", en: "Bakery" },
    dessert_shop: { ar: "محل حلويات", en: "Dessert Shop" },
    juice_ice_cream_shop: { ar: "محل عصائر وآيس كريم", en: "Juice & Ice Cream Shop" },
    cloud_kitchen: { ar: "مطبخ سحابي", en: "Cloud Kitchen" },
};

export function isBusinessType(value: unknown): value is BusinessType {
    return typeof value === "string" && (BUSINESS_TYPES as readonly string[]).includes(value);
}

export function getBusinessTypeLabel(type: BusinessType, locale: "ar" | "en" = "ar"): string {
    return BUSINESS_TYPE_LABELS[type][locale];
}

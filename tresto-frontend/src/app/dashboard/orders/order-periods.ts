/** The periods the orders API accepts (`GET /orders/get?period=`). */
export const ORDER_PERIODS = [
    { value: "today", label: "اليوم" },
    { value: "week", label: "هذا الأسبوع" },
    { value: "month", label: "هذا الشهر" },
    { value: "all", label: "كل الطلبات" },
] as const;

export type OrderPeriod = (typeof ORDER_PERIODS)[number]["value"];

export function isOrderPeriod(value: unknown): value is OrderPeriod {
    return ORDER_PERIODS.some((period) => period.value === value);
}

/** Reads `?period=` from the URL, falling back to today for anything missing or unknown. */
export function parseOrderPeriod(value: string | string[] | undefined): OrderPeriod {
    const candidate = Array.isArray(value) ? value[0] : value;

    return isOrderPeriod(candidate) ? candidate : "today";
}

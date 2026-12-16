"use client";

import { Check } from "lucide-react";
import { ALL_ORDER_TYPES } from "@/helpers/order-types";
import { ORDER_TYPE_LABELS, type OrderType } from "@/models/restaurant-account";
import { Field } from "./discount-form-dialog";

/**
 * "Applies to" checkboxes for a discount or promo code: pickup, delivery and dine-in.
 */
export default function OrderTypesField({
    value,
    onChange,
    error,
}: {
    value: OrderType[];
    onChange: (value: OrderType[]) => void;
    error?: string;
}) {
    function toggle(orderType: OrderType) {
        const next = value.includes(orderType)
            ? value.filter((type) => type !== orderType)
            : [...value, orderType];

        // Keep the backend's order so comparisons and labels stay stable.
        onChange(ALL_ORDER_TYPES.filter((type) => next.includes(type)));
    }

    return (
        <Field label="يطبق على" error={error}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {ALL_ORDER_TYPES.map((orderType) => {
                    const isSelected = value.includes(orderType);

                    return (
                        <button
                            key={orderType}
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            onClick={() => toggle(orderType)}
                            className={`flex h-11 items-center gap-2 rounded-lg border px-3 text-right text-sm transition ${isSelected ? "border-primary bg-primary/10" : "hover:bg-muted"
                                }`}
                        >
                            <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${isSelected
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "bg-background"
                                    }`}
                            >
                                {isSelected && <Check size={14} strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1 truncate">{ORDER_TYPE_LABELS[orderType]}</span>
                        </button>
                    );
                })}
            </div>
        </Field>
    );
}

/** Client-side check shared by the discount and promo code forms. */
export function validateOrderTypes(orderTypes: OrderType[]): string | null {
    return orderTypes.length === 0 ? "اختر نوع طلب واحد على الأقل." : null;
}

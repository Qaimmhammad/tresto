"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { callAction } from "@/helpers/action-result";
import { setDiscountRoundingAction, type DiscountRounding } from "./actions";

const OPTIONS: { value: DiscountRounding; label: string; example: string }[] = [
    { value: "up", label: "للأعلى", example: "لصالح الزبون: خصم 150 يصبح 250 د.ع" },
    { value: "down", label: "للأسفل", example: "لصالح المطعم: خصم 150 يصبح 0 د.ع" },
];

/**
 * The owner's choice of how discounts are rounded to 250 IQD, the smallest coin.
 * Applies to every meal discount and promo code of the restaurant.
 */
export default function DiscountRoundingSetting({ initialRounding }: { initialRounding: DiscountRounding | null }) {
    const [rounding, setRounding] = useState<DiscountRounding | null>(initialRounding);
    const [saving, setSaving] = useState<DiscountRounding | null>(null);
    const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

    async function choose(value: DiscountRounding) {
        if (value === rounding || saving) {
            return;
        }

        setSaving(value);
        setMessage(null);

        const result = await callAction(() => setDiscountRoundingAction(value));

        setSaving(null);

        if (!result.success) {
            setMessage({ type: "error", text: result.message });
            return;
        }

        setRounding(result.data);
        setMessage({ type: "success", text: "تم حفظ طريقة التقريب." });
    }

    return (
        <section className="mb-6 rounded-xl border p-4" aria-labelledby="discount-rounding-title">
            <h2 id="discount-rounding-title" className="text-base font-semibold">تقريب الخصومات</h2>
            <p className="mt-1 text-sm text-muted-foreground">
                أصغر فئة نقدية 250 د.ع، لذلك يُقرَّب كل خصم وكود خصم إلى أقرب 250 د.ع.
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby="discount-rounding-title">
                {OPTIONS.map((option) => {
                    const isSelected = rounding === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={saving !== null}
                            onClick={() => choose(option.value)}
                            className={`rounded-xl border p-3 text-right transition-colors disabled:opacity-60 ${isSelected
                                ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                                : "hover:bg-muted"
                                }`}
                        >
                            <span className="flex items-center gap-2 text-sm font-semibold">
                                {saving === option.value && <Loader2 className="size-4 animate-spin" />}
                                {option.label}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">{option.example}</span>
                        </button>
                    );
                })}
            </div>

            {message && (
                <p
                    role="status"
                    className={`mt-2 text-xs font-semibold ${message.type === "error" ? "text-ui-accent" : "text-green-700"}`}
                >
                    {message.text}
                </p>
            )}
        </section>
    );
}

"use client";

import { callAction } from "@/helpers/action-result";

import { useMemo, useState } from "react";
import { Check, LoaderCircle, Search } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type Discount from "@/models/discount-model";
import type { DiscountMeal, DiscountType } from "@/models/discount-model";
import type { OrderType } from "@/models/restaurant-account";
import { ALL_ORDER_TYPES } from "@/helpers/order-types";
import { saveDiscountAction } from "./actions";
import OrderTypesField, { validateOrderTypes } from "./order-types-field";
import {
    formatPrice,
    fromDateTimeInputValue,
    toDateTimeInputValue,
    toNullableNumber,
} from "./offer-helpers";

type DiscountFormDialogProps = {
    open: boolean;
    discount: Discount | null;
    meals: DiscountMeal[];
    onOpenChange: (open: boolean) => void;
    onSaved: (discount: Discount) => void;
};

const inputClassName =
    "h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none transition focus:border-primary";

export default function DiscountFormDialog({
    open,
    discount,
    meals,
    onOpenChange,
    onSaved,
}: DiscountFormDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" dir="rtl">
                {open && (
                    <DiscountForm
                        key={discount?.id ?? "new"}
                        discount={discount}
                        meals={meals}
                        onCancel={() => onOpenChange(false)}
                        onSaved={onSaved}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function DiscountForm({
    discount,
    meals,
    onCancel,
    onSaved,
}: {
    discount: Discount | null;
    meals: DiscountMeal[];
    onCancel: () => void;
    onSaved: (discount: Discount) => void;
}) {
    const [name, setName] = useState(discount?.name ?? "");
    const [type, setType] = useState<DiscountType>(discount?.type ?? "percentage");
    const [value, setValue] = useState(discount ? String(discount.value) : "");
    const [maxDiscountAmount, setMaxDiscountAmount] = useState(
        discount?.maxDiscountAmount ? String(discount.maxDiscountAmount) : ""
    );
    const [startsAt, setStartsAt] = useState(toDateTimeInputValue(discount?.startsAt ?? null));
    const [endsAt, setEndsAt] = useState(toDateTimeInputValue(discount?.endsAt ?? null));
    const [isActive, setIsActive] = useState(discount?.isActive ?? true);
    const [orderTypes, setOrderTypes] = useState<OrderType[]>(discount?.orderTypes ?? [...ALL_ORDER_TYPES]);
    const [selectedMealIds, setSelectedMealIds] = useState<string[]>(
        discount?.meals.map((meal) => meal.id) ?? []
    );
    const [mealSearch, setMealSearch] = useState("");

    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const filteredMeals = useMemo(
        () => meals.filter((meal) => meal.name.toLowerCase().includes(mealSearch.toLowerCase())),
        [meals, mealSearch]
    );

    const allFilteredSelected =
        filteredMeals.length > 0 &&
        filteredMeals.every((meal) => selectedMealIds.includes(meal.id));

    function toggleMeal(mealId: string) {
        setSelectedMealIds((previous) =>
            previous.includes(mealId)
                ? previous.filter((id) => id !== mealId)
                : [...previous, mealId]
        );
    }

    function toggleAllFilteredMeals() {
        const filteredIds = filteredMeals.map((meal) => meal.id);

        setSelectedMealIds((previous) =>
            allFilteredSelected
                ? previous.filter((id) => !filteredIds.includes(id))
                : Array.from(new Set([...previous, ...filteredIds]))
        );
    }

    function validate(): Record<string, string> {
        const errors: Record<string, string> = {};
        const numericValue = Number(value);

        if (name.trim().length < 2) {
            errors.name = "يرجى إدخال اسم للخصم (حرفان على الأقل).";
        }

        if (!value || !Number.isInteger(numericValue) || numericValue < 1) {
            errors.value = "يرجى إدخال قيمة خصم صحيحة أكبر من صفر.";
        } else if (type === "percentage" && numericValue > 100) {
            errors.value = "لا يمكن أن تتجاوز نسبة الخصم 100%.";
        }

        if (type === "percentage" && maxDiscountAmount && Number(maxDiscountAmount) < 1) {
            errors.max_discount_amount = "يجب أن يكون الحد الأقصى أكبر من صفر.";
        }

        if (startsAt && endsAt && new Date(endsAt) < new Date(startsAt)) {
            errors.ends_at = "يجب أن يكون تاريخ الانتهاء بعد تاريخ البداية.";
        }

        const orderTypesError = validateOrderTypes(orderTypes);
        if (orderTypesError) {
            errors.order_types = orderTypesError;
        }

        return errors;
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const errors = validate();
        setFieldErrors(errors);
        setFormError(null);

        if (Object.keys(errors).length > 0) {
            return;
        }

        setIsSaving(true);

        const result = await callAction(() => saveDiscountAction(discount?.id ?? null, {
            name: name.trim(),
            type,
            value: Number(value),
            maxDiscountAmount: type === "percentage" ? toNullableNumber(maxDiscountAmount) : null,
            startsAt: fromDateTimeInputValue(startsAt),
            endsAt: fromDateTimeInputValue(endsAt),
            isActive,
            mealIds: selectedMealIds,
            orderTypes,
        }));

        setIsSaving(false);

        if (!result.success) {
            setFormError(result.message);
            setFieldErrors(result.errors ?? {});
            return;
        }

        onSaved(result.data);
    }

    return (
        <>
            <DialogHeader className="pr-8 text-right">
                <DialogTitle>{discount ? "تعديل الخصم" : "إضافة خصم جديد"}</DialogTitle>
                <DialogDescription>
                    يُطبَّق الخصم تلقائياً على الوجبات المختارة خلال فترة سريانه.
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-5">
                <Field label="اسم الخصم" error={fieldErrors.name}>
                    <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="مثال: عرض الصيف"
                        className={inputClassName}
                        maxLength={100}
                    />
                </Field>

                <Field label="نوع الخصم" error={fieldErrors.type}>
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
                        {([
                            { value: "percentage", label: "نسبة مئوية %" },
                            { value: "fixed", label: "مبلغ ثابت" },
                        ] as const).map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => setType(option.value)}
                                className={`h-10 rounded-lg text-sm font-semibold transition ${type === option.value
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                        label={type === "percentage" ? "نسبة الخصم (%)" : "مبلغ الخصم (IQD)"}
                        error={fieldErrors.value}
                    >
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={type === "percentage" ? 100 : undefined}
                            value={value}
                            onChange={(event) => setValue(event.target.value)}
                            placeholder={type === "percentage" ? "مثال: 20" : "مثال: 2000"}
                            className={inputClassName}
                            dir="ltr"
                        />
                    </Field>

                    {type === "percentage" && (
                        <Field
                            label="الحد الأقصى للخصم (اختياري)"
                            error={fieldErrors.max_discount_amount}
                        >
                            <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                value={maxDiscountAmount}
                                onChange={(event) => setMaxDiscountAmount(event.target.value)}
                                placeholder="بدون حد"
                                className={inputClassName}
                                dir="ltr"
                            />
                        </Field>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="تاريخ البداية (اختياري)" error={fieldErrors.starts_at}>
                        <input
                            type="datetime-local"
                            value={startsAt}
                            onChange={(event) => setStartsAt(event.target.value)}
                            className={inputClassName}
                        />
                    </Field>

                    <Field label="تاريخ الانتهاء (اختياري)" error={fieldErrors.ends_at}>
                        <input
                            type="datetime-local"
                            value={endsAt}
                            onChange={(event) => setEndsAt(event.target.value)}
                            className={inputClassName}
                        />
                    </Field>
                </div>

                <OrderTypesField
                    value={orderTypes}
                    onChange={setOrderTypes}
                    error={fieldErrors.order_types}
                />

                <ActiveSwitch
                    checked={isActive}
                    onChange={setIsActive}
                    label="تفعيل الخصم"
                    description="الخصم المتوقف لا يُطبَّق على الطلبات."
                />

                <Field
                    label={`الوجبات المشمولة (${selectedMealIds.length})`}
                    error={fieldErrors.meal_ids}
                >
                    <div className="rounded-xl border">
                        <div className="flex items-center gap-2 border-b p-2">
                            <div className="relative flex-1">
                                <Search
                                    size={16}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                />
                                <input
                                    type="text"
                                    value={mealSearch}
                                    onChange={(event) => setMealSearch(event.target.value)}
                                    placeholder="البحث عن وجبة..."
                                    className="h-9 w-full rounded-lg bg-muted/60 pl-3 pr-9 text-sm outline-none"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={toggleAllFilteredMeals}
                                disabled={filteredMeals.length === 0}
                                className="h-9 shrink-0 rounded-[10px] px-3 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
                            >
                                {allFilteredSelected ? "إلغاء تحديد الكل" : "تحديد الكل"}
                            </button>
                        </div>

                        <div className="max-h-52 overflow-y-auto p-1">
                            {meals.length === 0 ? (
                                <p className="p-4 text-center text-sm text-muted-foreground">
                                    لا توجد وجبات بعد. أضف وجبات من صفحة الوجبات أولاً.
                                </p>
                            ) : filteredMeals.length === 0 ? (
                                <p className="p-4 text-center text-sm text-muted-foreground">
                                    لا توجد نتائج مطابقة.
                                </p>
                            ) : (
                                filteredMeals.map((meal) => {
                                    const isSelected = selectedMealIds.includes(meal.id);

                                    return (
                                        <button
                                            key={meal.id}
                                            type="button"
                                            onClick={() => toggleMeal(meal.id)}
                                            aria-pressed={isSelected}
                                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-right text-sm transition ${isSelected ? "bg-primary/10" : "hover:bg-muted"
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

                                            <span className="min-w-0 flex-1 truncate">{meal.name}</span>

                                            <span className="shrink-0 text-xs text-muted-foreground" dir="ltr">
                                                {formatPrice(meal.price)}
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        لا يمكن أن تمتلك الوجبة خصمين فعّالين في نفس الفترة لنفس نوع الطلب.
                    </p>
                </Field>

                {formError && (
                    <p className="rounded-lg bg-ui-context-bg p-3 text-sm text-ui-accent">{formError}</p>
                )}

                <div className="flex gap-2">
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-primary font-semibold text-primary-foreground disabled:opacity-50"
                    >
                        {isSaving ? (
                            <>
                                <LoaderCircle className="h-5 w-5 animate-spin" />
                                جاري الحفظ...
                            </>
                        ) : discount ? (
                            "حفظ التعديلات"
                        ) : (
                            "إنشاء الخصم"
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSaving}
                        className="h-11 rounded-lg border px-5 font-semibold disabled:opacity-50"
                    >
                        إلغاء
                    </button>
                </div>
            </form>
        </>
    );
}

export function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-semibold">{label}</label>
            {children}
            {error && <p className="mt-1.5 text-xs text-ui-accent">{error}</p>}
        </div>
    );
}

export function ActiveSwitch({
    checked,
    onChange,
    label,
    description,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    description: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className="flex w-full items-center justify-between gap-4 rounded-xl border p-3 text-right"
        >
            <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs text-muted-foreground">{description}</span>
            </span>

            <span
                dir="ltr"
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-primary" : "bg-gray-300"
                    }`}
            >
                <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-5.5" : "left-0.5"
                        }`}
                />
            </span>
        </button>
    );
}

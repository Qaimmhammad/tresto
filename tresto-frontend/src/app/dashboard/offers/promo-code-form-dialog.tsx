"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import { LoaderCircle, Shuffle } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { DiscountType } from "@/models/discount-model";
import type PromoCode from "@/models/promo-code-model";
import type { OrderType } from "@/models/restaurant-account";
import { ALL_ORDER_TYPES } from "@/helpers/order-types";
import { savePromoCodeAction } from "./actions";
import OrderTypesField, { validateOrderTypes } from "./order-types-field";
import { ActiveSwitch, Field } from "./discount-form-dialog";
import {
    fromDateTimeInputValue,
    toDateTimeInputValue,
    toNullableNumber,
} from "./offer-helpers";

type PromoCodeFormDialogProps = {
    open: boolean;
    promoCode: PromoCode | null;
    onOpenChange: (open: boolean) => void;
    onSaved: (promoCode: PromoCode) => void;
};

const inputClassName =
    "h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none transition focus:border-primary";

const CODE_PATTERN = /^[A-Z0-9_-]+$/;

function generateCode(): string {
    const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    return Array.from(
        { length: 8 },
        () => characters[Math.floor(Math.random() * characters.length)]
    ).join("");
}

export default function PromoCodeFormDialog({
    open,
    promoCode,
    onOpenChange,
    onSaved,
}: PromoCodeFormDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" dir="rtl">
                {open && (
                    <PromoCodeForm
                        key={promoCode?.id ?? "new"}
                        promoCode={promoCode}
                        onCancel={() => onOpenChange(false)}
                        onSaved={onSaved}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function PromoCodeForm({
    promoCode,
    onCancel,
    onSaved,
}: {
    promoCode: PromoCode | null;
    onCancel: () => void;
    onSaved: (promoCode: PromoCode) => void;
}) {
    const [code, setCode] = useState(promoCode?.code ?? "");
    const [type, setType] = useState<DiscountType>(promoCode?.type ?? "percentage");
    const [value, setValue] = useState(promoCode ? String(promoCode.value) : "");
    const [maxDiscountAmount, setMaxDiscountAmount] = useState(
        promoCode?.maxDiscountAmount ? String(promoCode.maxDiscountAmount) : ""
    );
    const [minOrderAmount, setMinOrderAmount] = useState(
        promoCode?.minOrderAmount != null ? String(promoCode.minOrderAmount) : ""
    );
    const [usageLimit, setUsageLimit] = useState(
        promoCode?.usageLimit != null ? String(promoCode.usageLimit) : ""
    );
    const [usageLimitPerCustomer, setUsageLimitPerCustomer] = useState(
        promoCode?.usageLimitPerCustomer != null ? String(promoCode.usageLimitPerCustomer) : ""
    );
    const [expiresAt, setExpiresAt] = useState(toDateTimeInputValue(promoCode?.expiresAt ?? null));
    const [isActive, setIsActive] = useState(promoCode?.isActive ?? true);
    const [orderTypes, setOrderTypes] = useState<OrderType[]>(promoCode?.orderTypes ?? [...ALL_ORDER_TYPES]);

    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    function validate(): Record<string, string> {
        const errors: Record<string, string> = {};
        const numericValue = Number(value);

        if (code.length < 3) {
            errors.code = "يجب أن يتكون الكود من 3 أحرف على الأقل.";
        } else if (!CODE_PATTERN.test(code)) {
            errors.code = "يجب أن يحتوي الكود على أحرف إنجليزية وأرقام و - و _ فقط.";
        }

        if (!value || !Number.isInteger(numericValue) || numericValue < 1) {
            errors.value = "يرجى إدخال قيمة خصم صحيحة أكبر من صفر.";
        } else if (type === "percentage" && numericValue > 100) {
            errors.value = "لا يمكن أن تتجاوز نسبة الخصم 100%.";
        }

        if (type === "percentage" && maxDiscountAmount && Number(maxDiscountAmount) < 1) {
            errors.max_discount_amount = "يجب أن يكون الحد الأقصى أكبر من صفر.";
        }

        if (minOrderAmount && Number(minOrderAmount) < 0) {
            errors.min_order_amount = "لا يمكن أن يكون الحد الأدنى سالباً.";
        }

        if (usageLimit && Number(usageLimit) < 1) {
            errors.usage_limit = "يجب أن يكون حد الاستخدام 1 على الأقل.";
        }

        if (usageLimitPerCustomer && Number(usageLimitPerCustomer) < 1) {
            errors.usage_limit_per_customer = "يجب أن يكون حد الاستخدام 1 على الأقل.";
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

        const result = await callAction(() => savePromoCodeAction(promoCode?.id ?? null, {
            code,
            type,
            value: Number(value),
            maxDiscountAmount: type === "percentage" ? toNullableNumber(maxDiscountAmount) : null,
            minOrderAmount: toNullableNumber(minOrderAmount),
            usageLimit: toNullableNumber(usageLimit),
            usageLimitPerCustomer: toNullableNumber(usageLimitPerCustomer),
            expiresAt: fromDateTimeInputValue(expiresAt),
            isActive,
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
                <DialogTitle>{promoCode ? "تعديل كود الخصم" : "إضافة كود خصم جديد"}</DialogTitle>
                <DialogDescription>
                    يُطبَّق الكود على إجمالي الطلب بعد خصومات الوجبات التلقائية.
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-5">
                <Field label="الكود" error={fieldErrors.code}>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={code}
                            onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s/g, ""))}
                            placeholder="SUMMER20"
                            className={`${inputClassName} font-mono tracking-wider`}
                            maxLength={50}
                            dir="ltr"
                        />

                        <button
                            type="button"
                            onClick={() => setCode(generateCode())}
                            className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold hover:bg-muted"
                        >
                            <Shuffle size={16} />
                            توليد
                        </button>
                    </div>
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
                            placeholder={type === "percentage" ? "مثال: 10" : "مثال: 2000"}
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

                <Field label="الحد الأدنى لقيمة الطلب (اختياري)" error={fieldErrors.min_order_amount}>
                    <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={minOrderAmount}
                        onChange={(event) => setMinOrderAmount(event.target.value)}
                        placeholder="بدون حد أدنى"
                        className={inputClassName}
                        dir="ltr"
                    />
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="عدد مرات الاستخدام الكلي (اختياري)" error={fieldErrors.usage_limit}>
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={usageLimit}
                            onChange={(event) => setUsageLimit(event.target.value)}
                            placeholder="غير محدود"
                            className={inputClassName}
                            dir="ltr"
                        />
                    </Field>

                    <Field
                        label="عدد المرات لكل زبون (اختياري)"
                        error={fieldErrors.usage_limit_per_customer}
                    >
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={usageLimitPerCustomer}
                            onChange={(event) => setUsageLimitPerCustomer(event.target.value)}
                            placeholder="غير محدود"
                            className={inputClassName}
                            dir="ltr"
                        />
                    </Field>
                </div>

                {usageLimitPerCustomer && (
                    <p className="-mt-3 text-xs text-muted-foreground">
                        عند تحديد عدد المرات لكل زبون، سيُطلب من الزبون إدخال رقم هاتفه لاستخدام الكود.
                    </p>
                )}

                <Field label="تاريخ انتهاء الكود (اختياري)" error={fieldErrors.expires_at}>
                    <input
                        type="datetime-local"
                        value={expiresAt}
                        onChange={(event) => setExpiresAt(event.target.value)}
                        className={inputClassName}
                    />
                </Field>

                <OrderTypesField
                    value={orderTypes}
                    onChange={setOrderTypes}
                    error={fieldErrors.order_types}
                />

                <ActiveSwitch
                    checked={isActive}
                    onChange={setIsActive}
                    label="تفعيل الكود"
                    description="الكود المتوقف لا يمكن استخدامه في الطلبات."
                />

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
                        ) : promoCode ? (
                            "حفظ التعديلات"
                        ) : (
                            "إنشاء الكود"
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

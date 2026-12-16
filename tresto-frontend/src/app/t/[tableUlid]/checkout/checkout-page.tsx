"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import {
    ArrowRight,
    Loader2,
    Phone,
    User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    createDineInOrderAction,
    type OrderItemPayload,
} from "./action";
import { useOrderStore } from "@/app/stores/use-order-store";
import PromoCodeSection from "@/app/components/promo-code-section";
import { formatIqd } from "@/helpers/meal-discount";

type CheckOutProps = {
    tableId: string;
    /** Table number from the table token, shown in the context badge. */
    tableNumber?: number | null;
};

export default function CheckoutPage({
    tableId,
    tableNumber,
}: CheckOutProps) {
    const storeCart = useOrderStore((state) => state.cart);
    // Copy of the cart taken when the order is placed, so the summary doesn't flash empty
    // between clearing the cart and the tracking page opening.
    const [placedItems, setPlacedItems] = useState<typeof storeCart | null>(null);
    const cartItems = placedItems ?? storeCart;
    // Counts quantities (2 burgers + 1 juice = 3), the same way the menu's cart bar does.
    const itemCount = cartItems.reduce((total, item) => total + item.quantity, 0);
    const clearCart = useOrderStore((state) => state.clearCart);
    const restaurantId = useOrderStore((state) => state.restaurantId);

    const [customerName, setCustomerName] = useState("");
    const [phone, setPhone] = useState("");
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);

    const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
    const [promoSubmitError, setPromoSubmitError] = useState<string | null>(null);
    const [isPhoneRequiredForPromo, setIsPhoneRequiredForPromo] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setPromoSubmitError(null);

        if (!customerName.trim()) {
            setError("يرجى إدخال اسم العميل.");
            return;
        }

        if (cartItems.length === 0) {
            setError("السلة فارغة.");
            return;
        }

        if (appliedPromoCode && isPhoneRequiredForPromo && !phone.trim()) {
            setError("يرجى إدخال رقم الهاتف لاستخدام كود الخصم.");
            return;
        }

        setLoading(true);

        const itemsPayload: OrderItemPayload[] = cartItems.map((item) => ({
            mealId: item.mealId,
            quantity: item.quantity,
            selectedOptions: item.selectedOptions,
        }));

        const result = await callAction(() => createDineInOrderAction(tableId, {
            customerName: customerName.trim(),
            customerPhoneNumber: phone.trim() || undefined,
            promoCode: appliedPromoCode,
            description: notes.trim() || undefined,
            items: itemsPayload,
        }));

        if (!result.success) {
            setLoading(false);

            if (result.field === "promo_code") {
                setAppliedPromoCode(null);
                setPromoSubmitError(result.message);
            } else if (result.field === "customer_phone_number") {
                setIsPhoneRequiredForPromo(true);
                setError(result.message);
            } else {
                setError(result.message);
            }

            return;
        }

        // Keep the button in its loading state while we move to the live tracking page.
        setPlacedItems(cartItems);
        clearCart();
        setAppliedPromoCode(null);
        router.replace(`/orders/${result.trackingToken}`);
    };

    return (
        <div
            className="min-h-screen w-full bg-ui-menu-bg pb-12 text-ui-ink"
            dir="rtl"
        >
            <header className="mx-auto flex h-[68px] max-w-[600px] items-center gap-3 border-b border-ui-line px-5">
                <Link
                    href={`/t/${tableId}`}
                    className="flex size-10 items-center justify-center rounded-[10px] border border-ui-line bg-white transition-colors hover:border-ui-accent/40"
                >
                    <ArrowRight className="w-5 h-5" />
                </Link>

                <h1 className="text-2xl font-semibold sm:text-[30px]">
                    إتمام الطلب
                </h1>

                
            </header>

            <form
                onSubmit={handleSubmit}
                className="mx-auto max-w-[600px] space-y-6 px-5 py-6"
            >
                {tableNumber != null && (
                    <p className="inline-flex h-7 items-center rounded-[14px] bg-ui-context-bg px-4 text-xs font-semibold text-ui-accent">
                        طاولة {tableNumber.toLocaleString("en-US", { minimumIntegerDigits: 2 })} · طلب داخل المطعم
                    </p>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                        <User className="size-4 text-ui-muted" strokeWidth={1.7} />
                        اسم العميل
                        <span className="text-destructive">*</span>
                    </label>

                    <input
                        type="text"
                        placeholder="أدخل اسمك الكامل"
                        value={customerName}
                        onChange={(e) =>
                            setCustomerName(e.target.value)
                        }
                        required
                        className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                    />
                </div>

                {isPhoneRequiredForPromo && (
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                            <Phone className="size-4 text-ui-muted" strokeWidth={1.7} />
                            رقم الهاتف (مطلوب لكود الخصم)
                            <span className="text-destructive">*</span>
                        </label>

                        <input
                            type="tel"
                            placeholder="07XXXXXXXXX"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                            dir="ltr"
                        />
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-semibold text-ui-ink block">
                        ملاحظات على الطلب (اختياري)
                    </label>

                    <textarea
                        placeholder="أي تعليمات إضافية للتحضير..."
                        value={notes}
                        onChange={(e) =>
                            setNotes(e.target.value)
                        }
                        rows={3}
                        className="w-full rounded-[10px] border border-ui-line bg-white px-4 py-3 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15 resize-none"
                    />
                </div>

                <section className="rounded-[14px] border border-ui-line bg-white p-5">
                    <h2 className="text-xl font-semibold text-ui-ink">
                        ملخص الطلب (
                        {itemCount.toLocaleString("en-US")})
                    </h2>

                    <div className="mt-4 space-y-3 text-[15px]">
                        {cartItems.map((item, idx) => (
                            <div
                                key={item.mealId + idx}
                                className="flex justify-between items-center gap-3"
                            >
                                <span>
                                    {item.name}{" "}
                                    <span className="text-muted-foreground font-semibold">
                                        x{item.quantity}
                                    </span>
                                </span>

                                <span className="shrink-0 text-left">
                                    <span className="font-semibold">
                                        {formatIqd((item.price || 0) * item.quantity)}
                                    </span>

                                    {item.originalPrice !== undefined &&
                                        item.originalPrice > (item.price ?? 0) && (
                                            <span className="block text-xs text-ui-muted line-through">
                                                {formatIqd(item.originalPrice * item.quantity)}
                                            </span>
                                        )}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>


                <PromoCodeSection
                    restaurantId={restaurantId}
                    items={cartItems}
                    orderType="dine_in"
                    customerPhoneNumber={phone}
                    appliedCode={appliedPromoCode}
                    onAppliedCodeChange={(code) => {
                        setAppliedPromoCode(code);
                        setPromoSubmitError(null);
                    }}
                    onPhoneRequired={() => setIsPhoneRequiredForPromo(true)}
                    submitError={promoSubmitError}
                />

                {error && (
                    <div className="rounded-[10px] border border-red-200 bg-ui-context-bg p-3 text-sm text-ui-accent">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={
                        loading ||
                        cartItems.length === 0
                    }
                    className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white transition-colors hover:bg-[#9a1e14] disabled:opacity-50"
                >
                    {loading && (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    )}

                    تأكيد وإرسال الطلب
                </button>
            </form>
        </div>
    );
}

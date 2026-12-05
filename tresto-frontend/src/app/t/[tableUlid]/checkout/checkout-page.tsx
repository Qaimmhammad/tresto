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
};

export default function CheckoutPage({
    tableId,
}: CheckOutProps) {
    const cartItems = useOrderStore((state) => state.cart);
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
        clearCart();
        setAppliedPromoCode(null);
        router.replace(`/orders/${result.trackingToken}`);
    };

    return (
        <div
            className="min-h-screen w-full bg-background border-x pb-12"
            dir="rtl"
        >
            <header className="p-4 border-b flex items-center justify-between max-w-xl mx-auto">
                <Link
                    href={`/t/${tableId}`}
                    className="p-2 hover:bg-accent rounded-lg transition-colors"
                >
                    <ArrowRight className="w-5 h-5" />
                </Link>

                <h1 className="font-bold text-base">
                    إتمام الطلب
                </h1>

                <div className="w-9" />
            </header>

            <form
                onSubmit={handleSubmit}
                className="p-4 space-y-6 max-w-xl mx-auto"
            >
                <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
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
                        className="w-full p-3 bg-muted/40 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                {isPhoneRequiredForPromo && (
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5" />
                            رقم الهاتف (مطلوب لكود الخصم)
                            <span className="text-destructive">*</span>
                        </label>

                        <input
                            type="tel"
                            placeholder="07XXXXXXXXX"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full p-3 bg-muted/40 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            dir="ltr"
                        />
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground block">
                        ملاحظات على الطلب (اختياري)
                    </label>

                    <textarea
                        placeholder="أي تعليمات إضافية للتحضير..."
                        value={notes}
                        onChange={(e) =>
                            setNotes(e.target.value)
                        }
                        rows={3}
                        className="w-full p-3 bg-muted/40 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                    />
                </div>

                <div className="space-y-2 pt-2 border-t">
                    <label className="text-xs font-bold text-muted-foreground block">
                        ملخص الوجبات ({cartItems.length})
                    </label>

                    <div className="bg-muted/30 p-4 rounded-xl border text-xs space-y-2.5">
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
                                    <span className="font-bold">
                                        {formatIqd((item.price || 0) * item.quantity)}
                                    </span>

                                    {item.originalPrice !== undefined &&
                                        item.originalPrice > (item.price ?? 0) && (
                                            <span className="block text-[11px] text-muted-foreground line-through">
                                                {formatIqd(item.originalPrice * item.quantity)}
                                            </span>
                                        )}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <PromoCodeSection
                    restaurantId={restaurantId}
                    items={cartItems}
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
                    <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-xl">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={
                        loading ||
                        cartItems.length === 0
                    }
                    className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-md"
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

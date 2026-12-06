"use client";

import { callAction } from "@/helpers/action-result";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ShoppingBag, Truck, Loader2, MapPin, Phone, User, Clock } from "lucide-react";
import Link from "next/link";
import { createOrderAction, type OrderItemPayload, type CreateOrderPayload, getBranchesAction, getAllowedOrderTypesAction, getDeliveryAreasForBranchesAction } from "./action";
import DeliveryAreaPicker, { initialDeliverySelection, type SelectedDeliveryArea } from "@/app/components/delivery-area-picker";
import type { CustomerDeliveryDistrict } from "@/api/delivery-areas/delivery-areas";
import type { OrderType } from "@/models/restaurant-account";
import { useOrderStore } from "@/app/stores/use-order-store";
import Branch from "@/models/branch-model";
import { useParams, useRouter } from "next/navigation";
import PromoCodeSection from "@/app/components/promo-code-section";
import { formatIqd } from "@/helpers/meal-discount";
import { isValidIraqiPhoneNumber, normalizeIraqiPhoneNumber } from "@/helpers/phone-number";



export default function CheckoutPage() {
    const [branches, setBranches] = useState<Branch[]>();
    const [selectedBranchId, setSelectedBranchId] = useState<string | number>("");

    const [branchesError, setBranchesError] = useState<string | null>(null);

    // The restaurant slug always comes from the route (/r/[restaurantSlug]/checkout).
    const { restaurantSlug: slug } = useParams<{ restaurantSlug: string }>();
    const router = useRouter();

    // Bumped when the delivery switches may have changed (e.g. an order was refused), to reload
    // the branches and the restaurant's order types.
    const [deliveryStateReload, setDeliveryStateReload] = useState(0);

    useEffect(() => {
        async function getBranches(restaurantSlug: string) {
            try {
                const branches = await getBranchesAction(restaurantSlug);
                setBranches(branches);

                if (branches && branches.length > 0) {
                    // Keep the customer's branch on a reload; otherwise start with the first one.
                    setSelectedBranchId((current) =>
                        current && branches.some((branch) => String(branch.id) === String(current))
                            ? current
                            : branches[0].id
                    );
                    setBranchesError(null);
                } else {
                    setBranchesError("لا توجد فروع متاحة لهذا المطعم حالياً.");
                }
            } catch {
                setBranches([]);
                setBranchesError("تعذر تحميل فروع المطعم. يرجى تحديث الصفحة والمحاولة مجدداً.");
            }
        }
        getBranches(slug);
    }, [slug, deliveryStateReload])
    const cartItems = useOrderStore((state) => state.cart);
    const totalAmount = useOrderStore((state) => state.getCartTotal());
    const clearCart = useOrderStore((state) => state.clearCart);
    const restaurantId = useOrderStore((state) => state.restaurantId);

    const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
    const [promoSubmitError, setPromoSubmitError] = useState<string | null>(null);
    const [isPhoneRequiredForPromo, setIsPhoneRequiredForPromo] = useState(false);
    const [requestedOrderType, setRequestedOrderType] = useState<"pickup" | "delivery">("pickup");
    // Which of pickup / delivery the restaurant accepts (e.g. cloud kitchens: delivery only).
    const [allowedOrderTypes, setAllowedOrderTypes] = useState<OrderType[]>(["pickup", "delivery"]);
    // Delivery is normally offered but the restaurant switched it off in every branch.
    const [isDeliveryPaused, setIsDeliveryPaused] = useState(false);
    const [areOrderTypesLoaded, setAreOrderTypesLoaded] = useState(false);

    useEffect(() => {
        let isCancelled = false;

        getAllowedOrderTypesAction(slug).then(({ types, deliveryPaused }) => {
            if (isCancelled) {
                return;
            }

            setAllowedOrderTypes(types);
            setIsDeliveryPaused(deliveryPaused);
            setAreOrderTypesLoaded(true);

            if (!types.includes("pickup") && types.includes("delivery")) {
                setRequestedOrderType("delivery");
            }
        });

        return () => {
            isCancelled = true;
        };
    }, [slug, deliveryStateReload]);

    const canPickup = allowedOrderTypes.includes("pickup");
    const canDeliver = allowedOrderTypes.includes("delivery");
    // Nothing can be ordered online right now (e.g. a delivery-only restaurant with delivery off).
    const hasNoOrderType = areOrderTypesLoaded && !canPickup && !canDeliver;

    // Base required fields
    const [customerName, setCustomerName] = useState<string>("");

    // Delivery fields
    const [phone, setPhone] = useState<string>("");
    const [isPhoneTouched, setIsPhoneTouched] = useState(false);
    const showPhoneError = isPhoneTouched && phone.trim() !== "" && !isValidIraqiPhoneNumber(phone);
    const [address, setAddress] = useState<string>("");

    // Delivery areas of every branch, keyed by branch id (a missing key = still loading, null = failed).
    // A branch delivers only when it has at least one enabled area, so loading all of them up front
    // tells us which branches deliver before the customer picks one.
    const [areasByBranch, setAreasByBranch] = useState<Record<string, CustomerDeliveryDistrict[] | null>>({});
    const [deliveryAreasReload, setDeliveryAreasReload] = useState(0);
    // The customer's area choice, tied to the branch it was made for so it never leaks to another branch.
    const [deliveryChoice, setDeliveryChoice] = useState<{
        branchId: string;
        path: string[];
        selected: SelectedDeliveryArea | null;
    } | null>(null);

    useEffect(() => {
        if (!canDeliver || !branches || branches.length === 0) {
            return;
        }

        let isCancelled = false;

        const branchIds = branches.map((branch) => String(branch.id));

        getDeliveryAreasForBranchesAction(branchIds)
            .catch(() => Object.fromEntries(branchIds.map((branchId) => [branchId, null])))
            .then((areas) => {
                if (!isCancelled) {
                    setAreasByBranch(areas);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [branches, canDeliver, deliveryAreasReload]);

    // The restaurant admin switched delivery off for this branch (temporarily).
    const isBranchDeliveryPaused = (branchId: string | number) =>
        branches?.find((branch) => String(branch.id) === String(branchId))?.delivery_available === false;
    const branchDelivers = (branchId: string | number) =>
        !isBranchDeliveryPaused(branchId) && (areasByBranch[String(branchId)]?.length ?? 0) > 0;
    const deliveringBranches = branches?.filter((branch) => branchDelivers(branch.id)) ?? [];
    const areAllBranchAreasLoaded = !!branches && branches.every((branch) => String(branch.id) in areasByBranch);
    // A failed load is not proof that a branch doesn't deliver, so only hide delivery on clear answers.
    const noBranchDelivers =
        areAllBranchAreasLoaded &&
        !Object.values(areasByBranch).some((areas) => areas === null) &&
        deliveringBranches.length === 0;
    const offerDelivery = canDeliver && !noBranchDelivers;

    // Fall back to pickup when delivery turns out to be unavailable everywhere.
    const orderType: "pickup" | "delivery" =
        requestedOrderType === "delivery" && !offerDelivery && canPickup ? "pickup" : requestedOrderType;
    // Delivery-only restaurant where no branch delivers yet: nothing can be ordered online.
    const isDeliveryUnavailable = orderType === "delivery" && !offerDelivery;
    // No way to order online at all right now (also covers delivery switched off everywhere).
    const cannotOrderOnline = isDeliveryUnavailable || hasNoOrderType;

    const branchKey = selectedBranchId ? String(selectedBranchId) : "";
    const branchAreas = branchKey in areasByBranch ? areasByBranch[branchKey] : undefined;
    const deliveryAreas = branchAreas ?? null;
    const isDeliveryAreasLoading = orderType === "delivery" && branchKey !== "" && branchAreas === undefined;
    // The chosen branch has delivery switched off right now, or has no delivery areas at all.
    const selectedBranchDeliveryPaused = orderType === "delivery" && branchKey !== "" && isBranchDeliveryPaused(branchKey);
    const selectedBranchHasNoDelivery =
        selectedBranchDeliveryPaused ||
        (orderType === "delivery" && Array.isArray(branchAreas) && branchAreas.length === 0);
    const firstDeliveringBranch = deliveringBranches[0];

    const initialChoice = useMemo(
        () => (branchAreas ? initialDeliverySelection(branchAreas) : { path: [], selected: null }),
        [branchAreas]
    );
    const currentChoice = deliveryChoice?.branchId === branchKey ? deliveryChoice : initialChoice;
    const deliveryAreaPath = currentChoice.path;
    const selectedDeliveryArea = currentChoice.selected;

    function selectBranch(branchId: string | number) {
        setSelectedBranchId(branchId);
        setDeliveryChoice(null);
    }

    function chooseOrderType(type: "pickup" | "delivery") {
        setRequestedOrderType(type);

        // Choosing delivery at a branch that doesn't deliver: move to one that does.
        if (type === "delivery" && branchKey && !branchDelivers(branchKey) && firstDeliveringBranch) {
            selectBranch(firstDeliveringBranch.id);
        }
    }

    // Takeaway arrival time
    const [arrivalTime, setArrivalTime] = useState<string>("15");

    const [notes, setNotes] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setPromoSubmitError(null);

        if (!customerName.trim()) {
            setError("يرجى إدخال اسم العميل.");
            return;
        }

        if (!selectedBranchId) {
            setError(branchesError ?? "يرجى اختيار الفرع.");
            return;
        }

        if (cannotOrderOnline) {
            setError(isDeliveryPaused ? "التوصيل غير متاح في الوقت الحالي." : "هذا المطعم لا يستقبل طلبات التوصيل حالياً.");
            return;
        }

        if (orderType === "delivery") {
            if (selectedBranchHasNoDelivery) {
                setError(
                    selectedBranchDeliveryPaused
                        ? "التوصيل غير متاح في الوقت الحالي في هذا الفرع."
                        : "هذا الفرع لا يوفّر التوصيل حالياً."
                );
                return;
            }
            if (!phone.trim()) {
                setError("يرجى إدخال رقم الهاتف للتوصيل.");
                return;
            }
            if (!isValidIraqiPhoneNumber(phone)) {
                setIsPhoneTouched(true);
                setError("يرجى إدخال رقم هاتف عراقي صحيح مكوّن من 11 رقماً ويبدأ بـ 07 (مثال: 07701234567).");
                return;
            }
            if (!selectedDeliveryArea) {
                setError("يرجى اختيار منطقة التوصيل.");
                return;
            }
            if (!address.trim()) {
                setError("يرجى إدخال عنوان التوصيل.");
                return;
            }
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

        // تجهيز الوصف بدمج وقت الوصول إن وجد مع الملاحظات
        const extraDescription = orderType === "pickup"
            ? `[وقت الوصول المتوقع: خلال ${arrivalTime} دقيقة] ${notes}`.trim()
            : notes;

        const payload: CreateOrderPayload = {
            customerName: customerName.trim(),
            customerPhoneNumber:
                (orderType === "delivery" ? normalizeIraqiPhoneNumber(phone) : phone.trim()) || undefined,
            address: orderType === "delivery" ? address.trim() : undefined,
            deliveryAreaId: orderType === "delivery" ? selectedDeliveryArea?.id : undefined,
            orderType: orderType,
            description: extraDescription || undefined,
            totalPrice: totalAmount,
            promoCode: appliedPromoCode,
            items: itemsPayload,
        };

        const result = await callAction(() => createOrderAction(selectedBranchId, payload));

        if (!result.success) {
            setLoading(false);

            if (result.field === "promo_code") {
                setAppliedPromoCode(null);
                setPromoSubmitError(result.message);
            } else if (result.field === "delivery_area") {
                // Coverage may have changed since the lists were loaded: reload them.
                setAreasByBranch({});
                setDeliveryChoice(null);
                setDeliveryAreasReload((count) => count + 1);
                setError(result.message);
            } else if (result.field === "delivery_unavailable") {
                // Delivery was switched off after the page loaded: reload the branch switches.
                setDeliveryStateReload((count) => count + 1);
                setError(result.message);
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
        <div className="min-h-screen w-full bg-ui-menu-bg pb-12 text-ui-ink" dir="rtl">
            <header className="mx-auto flex h-[68px] max-w-[600px] items-center gap-3 border-b border-ui-line px-5">
                <Link href={`/r/${slug}`} aria-label="العودة إلى القائمة" className="flex size-10 items-center justify-center rounded-[10px] border border-ui-line bg-white transition-colors hover:border-ui-accent/40">
                    <ArrowRight className="w-5 h-5" />
                </Link>
                <h1 className="text-2xl font-semibold sm:text-[30px]">إتمام الطلب</h1>
                
            </header>

            <form onSubmit={handleSubmit} className="mx-auto max-w-[600px] space-y-6 px-5 py-6">
                {/* Order Type Selection */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-ui-ink block">طريقة الاستلام</label>
                    {cannotOrderOnline ? (
                        <p role="alert" className="rounded-[10px] bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                            {isDeliveryPaused
                                ? "التوصيل غير متاح في الوقت الحالي، ولا يمكن إرسال الطلب عبر الموقع الآن."
                                : "هذا المطعم لا يستقبل طلبات التوصيل حالياً، ولا يمكن إرسال الطلب عبر الموقع الآن."}
                        </p>
                    ) : isDeliveryPaused && canPickup ? (
                        <p role="status" className="rounded-[10px] bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                            التوصيل غير متاح في الوقت الحالي. يمكنك الطلب للاستلام من الفرع.
                        </p>
                    ) : !canPickup && canDeliver && (
                        <p className="rounded-[10px] bg-ui-cream p-3 text-sm font-semibold text-ui-accent">
                            هذا المطعم يستقبل طلبات التوصيل فقط.
                        </p>
                    )}
                    <div className={`grid gap-3 ${canPickup && offerDelivery ? "grid-cols-2" : "grid-cols-1"}`}>
                        {canPickup && (
                        <button
                            type="button"
                            onClick={() => chooseOrderType("pickup")}
                            aria-pressed={orderType === "pickup"}
                            className={`min-h-[46px] rounded-[10px] border flex items-center justify-center gap-2 px-3 py-2 text-center text-sm leading-snug font-semibold transition-all ${orderType === "pickup" ? "border-ui-accent bg-ui-accent text-white" : "border-ui-line bg-white text-ui-ink hover:border-ui-accent/40"
                                }`}
                        >
                            <ShoppingBag className="size-5" strokeWidth={1.7} />
                            استلام من الفرع (طلب مسبق)
                        </button>
                        )}

                        {offerDelivery && (
                        <button
                            type="button"
                            onClick={() => chooseOrderType("delivery")}
                            aria-pressed={orderType === "delivery"}
                            className={`min-h-[46px] rounded-[10px] border flex items-center justify-center gap-2 px-3 py-2 text-center text-sm leading-snug font-semibold transition-all ${orderType === "delivery" ? "border-ui-accent bg-ui-accent text-white" : "border-ui-line bg-white text-ui-ink hover:border-ui-accent/40"
                                }`}
                        >
                            <Truck className="size-5" strokeWidth={1.7} />
                            توصيل للعنوان
                        </button>
                        )}
                    </div>
                </div>

                {/* Customer Name Field */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                        <User className="size-4 text-ui-muted" strokeWidth={1.7} /> اسم العميل <span className="text-destructive">*</span>
                    </label>
                    <input
                        type="text"
                        placeholder="أدخل اسمك الكامل"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        required
                        className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                    />
                </div>

                {/* Branch Selection */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-ui-ink block">اختر الفرع</label>
                    <select
                        value={selectedBranchId}
                        onChange={(e) => selectBranch(e.target.value)}
                        className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                    >
                        {branches?.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.name}
                                {orderType !== "delivery"
                                    ? ""
                                    : b.delivery_available === false
                                        ? " (التوصيل غير متاح حالياً)"
                                        : areasByBranch[String(b.id)]?.length === 0
                                            ? " (لا يوفّر التوصيل)"
                                            : ""}
                            </option>
                        ))}
                    </select>

                    {branchesError && (
                        <p className="text-xs font-semibold text-destructive">{branchesError}</p>
                    )}
                </div>

                {/* Dynamic Conditional Fields based on Order Type */}
                {cannotOrderOnline ? null : selectedBranchHasNoDelivery ? (
                    // The chosen branch doesn't deliver: explain why and offer one-click ways out,
                    // instead of asking for a phone and address that can't be used.
                    <div role="alert" className="space-y-3 rounded-[14px] border border-amber-200 bg-amber-50 p-4">
                        <p className="text-xs font-semibold text-amber-800">
                            {selectedBranchDeliveryPaused
                                ? "التوصيل غير متاح في الوقت الحالي في هذا الفرع."
                                : "هذا الفرع لا يوفّر التوصيل حالياً."}
                        </p>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            {firstDeliveringBranch && (
                                <button
                                    type="button"
                                    onClick={() => selectBranch(firstDeliveringBranch.id)}
                                    className="h-[46px] flex-1 rounded-[10px] border border-ui-line bg-white px-3 text-sm font-semibold hover:border-ui-accent/40"
                                >
                                    التوصيل من {firstDeliveringBranch.name}
                                </button>
                            )}
                            {canPickup && (
                                <button
                                    type="button"
                                    onClick={() => chooseOrderType("pickup")}
                                    className="h-[46px] flex-1 rounded-[10px] border border-ui-line bg-white px-3 text-sm font-semibold hover:border-ui-accent/40"
                                >
                                    التبديل إلى الاستلام من الفرع
                                </button>
                            )}
                        </div>
                    </div>
                ) : orderType === "delivery" ? (
                    <div className="space-y-4 rounded-[14px] border border-ui-line bg-white p-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                                <Phone className="size-4 text-ui-muted" strokeWidth={1.7} /> رقم الهاتف <span className="text-destructive">*</span>
                            </label>
                            <input
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                placeholder="07XXXXXXXXX"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s\-().]/g, ""))}
                                required
                                maxLength={20}
                                onBlur={() => setIsPhoneTouched(true)}
                                aria-invalid={showPhoneError}
                                className={`h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15 ${showPhoneError ? "border-destructive" : ""}`}
                                dir="ltr"
                            />
                            {showPhoneError && (
                                <p className="text-xs font-semibold text-destructive">
                                    رقم الهاتف غير صحيح. يجب أن يتكوّن من 11 رقماً ويبدأ بـ 07.
                                </p>
                            )}
                        </div>

                        <DeliveryAreaPicker
                            areas={deliveryAreas}
                            isLoading={isDeliveryAreasLoading}
                            loadError={
                                branchAreas === null
                                    ? "تعذر تحميل مناطق التوصيل. يرجى تحديث الصفحة والمحاولة مجدداً."
                                    : null
                            }
                            path={deliveryAreaPath}
                            onPathChange={(path, selected) => {
                                setDeliveryChoice({ branchId: branchKey, path, selected });
                            }}
                        />

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                                <MapPin className="size-4 text-ui-muted" strokeWidth={1.7} /> تفاصيل العنوان <span className="text-destructive">*</span>
                            </label>
                            <textarea
                                placeholder="الشارع، رقم الدار أو البناية، أقرب نقطة دالة..."
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                required
                                rows={2}
                                className="w-full rounded-[10px] border border-ui-line bg-white px-4 py-3 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15 resize-none"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4 rounded-[14px] border border-ui-line bg-white p-4">
                        {isPhoneRequiredForPromo && (
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                                    <Phone className="size-4 text-ui-muted" strokeWidth={1.7} /> رقم الهاتف (مطلوب لكود الخصم) <span className="text-destructive">*</span>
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
                        <label className="text-sm font-semibold text-ui-ink flex items-center gap-1.5">
                            <Clock className="size-4 text-ui-muted" strokeWidth={1.7} /> وقت الوصول المتوقع إلى المطعم
                        </label>
                        <select
                            value={arrivalTime}
                            onChange={(e) => setArrivalTime(e.target.value)}
                            className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                        >
                            <option value="15">خلال 15 دقيقة</option>
                            <option value="30">خلال 30 دقيقة</option>
                            <option value="45">خلال 45 دقيقة</option>
                            <option value="60">خلال ساعة</option>
                        </select>
                        </div>
                    </div>
                )}

                {/* Additional Notes (description) */}
                <div className="space-y-2">
                    <label className="text-sm font-semibold text-ui-ink block">ملاحظات على الطلب (اختياري)</label>
                    <textarea
                        placeholder="أي تعليمات إضافية للتحضير..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                        className="w-full rounded-[10px] border border-ui-line bg-white px-4 py-3 text-[15px] text-ui-ink outline-none placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15 resize-none"
                    />
                </div>

                {/* Order Summary */}
                <section className="rounded-[14px] border border-ui-line bg-white p-5">
                    <h2 className="text-xl font-semibold text-ui-ink">ملخص الطلب ({cartItems.length.toLocaleString("ar-IQ")})</h2>
                    <div className="mt-4 space-y-3 text-[15px]">
                        {cartItems.map((item, idx) => (
                            <div key={item.mealId + idx} className="flex justify-between items-center gap-3">
                                <span>
                                    {item.name} <span className="text-muted-foreground font-semibold">x{item.quantity}</span>
                                </span>
                                <span className="shrink-0 text-left">
                                    <span className="font-semibold">{formatIqd((item.price || 0) * item.quantity)}</span>
                                    {item.originalPrice !== undefined && item.originalPrice > (item.price ?? 0) && (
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
                    customerPhoneNumber={phone}
                    appliedCode={appliedPromoCode}
                    onAppliedCodeChange={(code) => {
                        setAppliedPromoCode(code);
                        setPromoSubmitError(null);
                    }}
                    onPhoneRequired={() => setIsPhoneRequiredForPromo(true)}
                    submitError={promoSubmitError}
                    delivery={
                        orderType === "delivery" && selectedDeliveryArea && branchKey
                            ? { branchId: branchKey, areaId: selectedDeliveryArea.id, fee: selectedDeliveryArea.deliveryFee }
                            : null
                    }
                />

                {error && (
                    <div className="rounded-[10px] border border-red-200 bg-ui-context-bg p-3 text-sm text-ui-accent">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading || cartItems.length === 0 || cannotOrderOnline || selectedBranchHasNoDelivery}
                    className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white transition-colors hover:bg-[#9a1e14] disabled:opacity-50"
                >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    تأكيد وإرسال الطلب
                </button>
            </form>
        </div>
    );
}
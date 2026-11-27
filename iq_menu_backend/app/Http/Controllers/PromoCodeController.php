<?php

namespace App\Http\Controllers;

use App\Http\Requests\QuoteOrderRequest;
use App\Http\Requests\StorePromoCodeRequest;
use App\Models\PromoCode;
use App\Models\Restaurant;
use App\Services\OrderPricingService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PromoCodeController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', PromoCode::class);

        $promoCodes = PromoCode::where('restaurant_id', $request->user()->restaurant_id)
            ->withCount(['orders as used_count' => fn ($query) => $query
                ->whereNotIn('status', PromoCode::NON_CONSUMING_ORDER_STATUSES)])
            ->latest()
            ->get();

        return response()->json([
            'data' => $promoCodes,
        ]);
    }

    public function store(StorePromoCodeRequest $request): JsonResponse
    {
        $this->authorize('create', PromoCode::class);

        $promoCode = PromoCode::create([
            ...$request->validated(),
            'restaurant_id' => $request->user()->restaurant_id,
        ]);

        return response()->json([
            'data' => $promoCode->loadCount(['orders as used_count' => fn ($query) => $query
                ->whereNotIn('status', PromoCode::NON_CONSUMING_ORDER_STATUSES)]),
        ], 201);
    }

    public function show(PromoCode $promoCode): JsonResponse
    {
        $this->authorize('view', $promoCode);

        $promoCode->loadCount(['orders as used_count' => fn ($query) => $query
            ->whereNotIn('status', PromoCode::NON_CONSUMING_ORDER_STATUSES)]);

        return response()->json([
            'data' => $promoCode,
        ]);
    }

    public function update(StorePromoCodeRequest $request, PromoCode $promoCode): JsonResponse
    {
        $this->authorize('update', $promoCode);

        $promoCode->update($request->validated());

        return response()->json([
            'data' => $promoCode->fresh()->loadCount(['orders as used_count' => fn ($query) => $query
                ->whereNotIn('status', PromoCode::NON_CONSUMING_ORDER_STATUSES)]),
        ]);
    }

    public function destroy(PromoCode $promoCode): JsonResponse
    {
        $this->authorize('delete', $promoCode);

        $promoCode->delete();

        return response()->json([
            'message' => 'Promo code deleted successfully.',
        ]);
    }

    /**
     * Public price preview of a cart with automatic meal discounts and an optional promo code.
     */
    public function quote(
        QuoteOrderRequest $request,
        Restaurant $restaurant,
        OrderPricingService $orderPricingService
    ): JsonResponse {
        // Closed / suspended restaurants cannot be ordered from, so there is nothing to quote.
        $restaurant->ensureAcceptsOrders();

        $pricing = $orderPricingService->calculate(
            restaurant: $restaurant,
            items: $request->validated('items'),
            promoCode: $request->validated('promo_code'),
            customerPhoneNumber: $request->validated('customer_phone_number'),
        );

        return response()->json([
            'data' => [
                'items' => collect($pricing['items'])->map(fn (array $line) => [
                    'meal_id' => $line['meal']->id,
                    'meal_name' => $line['meal']->name,
                    'quantity' => $line['quantity'],
                    'original_unit_price' => $line['original_unit_price'],
                    'discount_amount' => $line['discount_amount'],
                    'unit_price' => $line['unit_price'],
                    'total_price' => $line['total_price'],
                ])->all(),
                'subtotal' => $pricing['subtotal'],
                'meal_discount_total' => $pricing['meal_discount_total'],
                'discounted_subtotal' => $pricing['discounted_subtotal'],
                'promo_code' => $pricing['promo_code']?->code,
                'promo_discount_amount' => $pricing['promo_discount_amount'],
                'total_price' => $pricing['total_price'],
            ],
        ]);
    }
}

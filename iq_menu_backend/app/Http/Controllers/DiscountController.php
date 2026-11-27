<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDiscountRequest;
use App\Models\Discount;
use App\Models\Meal;
use App\Services\DiscountService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DiscountController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private DiscountService $discountService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Discount::class);

        $discounts = Discount::where('restaurant_id', $request->user()->restaurant_id)
            ->with('meals:id,name,price')
            ->latest()
            ->get();

        return response()->json([
            'data' => $discounts,
        ]);
    }

    public function store(StoreDiscountRequest $request): JsonResponse
    {
        $this->authorize('create', Discount::class);

        $discount = $this->discountService->create(
            $request->validated(),
            $request->user()->restaurant_id
        );

        return response()->json([
            'data' => $discount,
        ], 201);
    }

    public function show(Discount $discount): JsonResponse
    {
        $this->authorize('view', $discount);

        return response()->json([
            'data' => $discount->load('meals:id,name,price'),
        ]);
    }

    public function update(StoreDiscountRequest $request, Discount $discount): JsonResponse
    {
        $this->authorize('update', $discount);

        $discount = $this->discountService->update($discount, $request->validated());

        return response()->json([
            'data' => $discount,
        ]);
    }

    public function destroy(Discount $discount): JsonResponse
    {
        $this->authorize('delete', $discount);

        $discount->delete();

        return response()->json([
            'message' => 'Discount deleted successfully.',
        ]);
    }

    /**
     * Assigns a discount to a meal, replacing (detaching, not deleting) any overlapping discount.
     */
    public function replaceMealDiscount(Request $request, Meal $meal): JsonResponse
    {
        $this->authorize('update', $meal);

        $validated = $request->validate([
            'discount_id' => [
                'required',
                'ulid',
                Rule::exists('discounts', 'id')->where('restaurant_id', $request->user()->restaurant_id),
            ],
        ]);

        $discount = Discount::findOrFail($validated['discount_id']);
        $this->authorize('update', $discount);

        $meal = $this->discountService->replaceMealDiscount($meal, $discount);

        return response()->json([
            'data' => $meal,
        ]);
    }

    /**
     * Detaches a discount from a meal. The discount itself is kept.
     */
    public function removeMealDiscount(Meal $meal, Discount $discount): JsonResponse
    {
        $this->authorize('update', $meal);
        $this->authorize('update', $discount);

        $meal->discounts()->detach($discount->id);

        return response()->json([
            'message' => 'Discount removed from meal successfully.',
        ]);
    }
}

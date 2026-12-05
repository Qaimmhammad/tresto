<?php

namespace App\Http\Controllers;

use App\Enums\PlanResource;
use App\Http\Requests\StoreMealRequest;
use App\Http\Requests\UpdateMealAvailabilityRequest;
use App\Models\Category;
use App\Models\Meal;
use App\Services\ObjectStorageService;
use App\Services\PlanLimitService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MealController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $requset)
    {
        $user = $requset->user();
        $meals = Meal::where('restaurant_id', $user->restaurant_id)
            ->orderBy('created_at')
            ->get();

        return response()->json([
            'data' => $meals,
        ]);
    }

    public function store(StoreMealRequest $request, PlanLimitService $planLimits)
    {
        $this->authorize('create', Meal::class);

        $category = Category::where('id', $request->category_id)
            ->where('restaurant_id', $request->user()->restaurant_id)
            ->firstOrFail();

        $meal = $planLimits->createWithinLimit(
            $request->user()->restaurant_id,
            PlanResource::Meals,
            fn () => Meal::create([
                'restaurant_id' => $request->user()->restaurant_id,
                'category_id' => $category->id,
                'name' => $request->name,
                'description' => $request->description,
                'price' => $request->price,
                'image_url' => $request->image_url,
                'is_available' => $request->boolean('is_available', true),
                'options' => $request->options ?? [],
            ])
        );

        return response()->json([
            'data' => $meal,
        ], 201);
    }

    public function show(Meal $meal)
    {
        return response()->json([
            'data' => $meal->withDiscountedPrice(),
        ]);
    }

    public function update(
        StoreMealRequest $request,
        Meal $meal,
        ObjectStorageService $storage
    ) {
        $this->authorize('update', $meal);

        if ($request->has('category_id')) {
            Category::where('id', $request->category_id)
                ->where('restaurant_id', $request->user()->restaurant_id)
                ->firstOrFail();
        }

        $validated = $request->validated();

        $oldImageUrl = $meal->image_url;

        $removeImage = $request->boolean('remove_image');

        unset($validated['remove_image']);

        if ($removeImage) {
            $validated['image_url'] = null;
        }

        $meal->update($validated);

        if (
            $oldImageUrl &&
            (
                $removeImage ||
                (
                    ! empty($validated['image_url']) &&
                    $validated['image_url'] !== $oldImageUrl
                )
            )
        ) {
            $storage->deleteByUrl($oldImageUrl);
        }

        return response()->json([
            'data' => $meal->fresh(),
        ]);
    }

    /**
     * Turns a meal on or off for ordering. Changes only `is_available`.
     */
    public function updateAvailability(UpdateMealAvailabilityRequest $request, Meal $meal): JsonResponse
    {
        $this->authorize('update', $meal);

        $meal->update(['is_available' => $request->boolean('is_available')]);

        return response()->json([
            'data' => [
                'id' => $meal->id,
                'is_available' => $meal->is_available,
            ],
        ]);
    }

    public function destroy(
        Meal $meal,
        ObjectStorageService $storage
    ) {
        $this->authorize('delete', $meal);

        $storage->deleteByUrl($meal->image_url);

        $meal->delete();

        return response()->json([
            'message' => 'Meal deleted successfully.',
        ]);
    }
}

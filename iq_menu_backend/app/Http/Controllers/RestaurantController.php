<?php

namespace App\Http\Controllers;

use App\Enums\BusinessType;
use App\Enums\RestaurantStatus;
use App\Http\Requests\StoreRestaurantRequest;
use App\Http\Requests\UpdateRestaurantAppearanceRequest;
use App\Models\Category;
use App\Models\Meal;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Services\RestaurantDeletionService;
use App\Services\RestaurantRegistrationService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use App\Services\DiscountCalculator;

class RestaurantController extends Controller
{
    use AuthorizesRequests;

    private const FEATURED_RESTAURANTS_LIMIT = 30;

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $this->authorize('viewAny', Restaurant::class);

        try {
            $restaurants = Restaurant::where('status', 'active')->withDeliveryState()->get();

            return response()->json($restaurants, 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to get restaurants.',
            ], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreRestaurantRequest $request, RestaurantRegistrationService $registration)
    {
        $data = $request->validated();

        $result = $registration->register($data['restaurant'], $data['admin'], $data['settings']);

        $token = $result['admin']->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Restaurant registered successfully.',
            'restaurant' => $result['restaurant'],
            'admin' => $result['admin'],
            'settings' => $result['settings'],
            'token' => $token,
        ], 201);
    }

    /**
     * Restaurant admin's manual temporary open/close switch for their own restaurant.
     * It never touches the platform status or the subscription.
     */
    public function updateAvailability(Request $request)
    {
        $validated = $request->validate([
            'is_manually_closed' => ['required', 'boolean'],
        ]);

        $restaurant = Restaurant::findOrFail($request->user()->restaurant_id);
        $this->authorize('update', $restaurant);

        $restaurant->setManuallyClosed((bool) $validated['is_manually_closed']);

        return response()->json($restaurant->fresh(), 200);
    }

    /**
     * Whether the owner's discounts round up or down to 250 IQD.
     */
    public function discountRounding(Request $request): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($request->user()->restaurant_id);
        $this->authorize('update', $restaurant);

        return response()->json(['discount_rounding' => $restaurant->discountRounding()]);
    }

    public function updateDiscountRounding(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'discount_rounding' => ['required', 'string', Rule::in(DiscountCalculator::ROUNDINGS)],
        ]);

        $restaurant = Restaurant::findOrFail($request->user()->restaurant_id);
        $this->authorize('update', $restaurant);

        $restaurant->forceFill(['discount_rounding' => $validated['discount_rounding']])->save();

        return response()->json(['discount_rounding' => $restaurant->discountRounding()]);
    }

    /**
     * The admin's own restaurant identity and look, for the appearance settings page.
     */
    public function appearance(Request $request): JsonResponse
    {
        $restaurant = Restaurant::with('settings')->findOrFail($request->user()->restaurant_id);
        $this->authorize('update', $restaurant);

        return response()->json($this->appearancePayload($restaurant));
    }

    /**
     * Saves the restaurant name, business type, logo, cover image, texts and colors at once.
     * A rename gives the restaurant a new slug built from the new name. Table QR codes use
     * /t/{table} links, so they keep working; old /r/{slug} links do not.
     */
    public function updateAppearance(UpdateRestaurantAppearanceRequest $request): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($request->user()->restaurant_id);
        $this->authorize('update', $restaurant);

        $validated = $request->validated();

        DB::transaction(function () use ($restaurant, $validated) {
            $restaurant->fill(array_intersect_key($validated, array_flip(['name', 'business_type'])));

            if ($restaurant->isDirty('name')) {
                $restaurant->slug = Restaurant::generateUniqueSlug($restaurant->name, $restaurant->getKey());
            }

            $restaurant->save();

            $restaurant->settings()->updateOrCreate([], [
                'title' => $validated['title'],
                'subtitle' => $validated['subtitle'] ?? null,
                'primary_color' => $validated['primary_color'],
                'secondary_color' => $validated['secondary_color'] ?? null,
                // The column is NOT NULL; an empty string means "no logo".
                'logo_url' => $validated['logo_url'] ?? '',
                'hero_image_url' => $validated['hero_image_url'] ?? null,
            ]);
        });

        return response()->json([
            'message' => 'Restaurant appearance updated successfully.',
            ...$this->appearancePayload($restaurant->fresh('settings')),
        ]);
    }

    /**
     * @return array{restaurant: Restaurant, settings: RestaurantSetting|null}
     */
    private function appearancePayload(Restaurant $restaurant): array
    {
        return [
            'restaurant' => $restaurant->makeHidden('settings'),
            'settings' => $restaurant->settings,
        ];
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        try {
            $restaurant = Restaurant::findOrFail($id);
            $this->authorize('view', $restaurant);

            return response()->json($restaurant, 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Restaurant not found.',
            ], 404);
        }
    }

    public function getRestaurantBySlug(Request $request)
    {
        $slug = $request->slug;

        $restaurant = Restaurant::where('slug', $slug)->firstOrFail();

        $restaurant_settings = RestaurantSetting::where('restaurant_id', $restaurant->id)->first();

        return response()->json([
            'restaurant' => $restaurant,
            'restaurant_settings' => $restaurant_settings,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        try {
            $validated = $request->validate([
                'name' => ['required', 'string', 'min:5', 'max:50'],
                'business_type' => ['sometimes', 'required', Rule::enum(BusinessType::class)],
            ]);

            $restaurant = Restaurant::findOrFail($id);
            $this->authorize('update', $restaurant);

            /*
            | The slug is intentionally kept on rename so shared /r/{slug} links keep working.
            */
            $restaurant->update($validated);

            return response()->json($restaurant, 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to update restaurant.',
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(
        string $id,
        RestaurantDeletionService $deletion
    ) {

        try {
            $restaurant = Restaurant::findOrFail($id);
            $this->authorize('delete', $restaurant);

            $deletion->delete($restaurant);

            return response()->json([
                'message' => 'Restaurant deleted successfully.',
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to delete restaurant.',
            ], 500);
        }
    }

    public function getPublicData(Request $request)
    {
        $slug = $request->query('slug');
        $restaurant = Restaurant::where('slug', $slug)->firstOrFail();
        $categories = Category::where('restaurant_id', $restaurant->id)->ordered()->get();
        $meals = Meal::where('restaurant_id', $restaurant->id)
            ->with(['discounts' => fn ($query) => $query->currentlyActive()])
            ->get()
            ->each(fn (Meal $meal) => $meal->withDiscountedPrice($restaurant->discountRounding()));

        return response()->json([
            'meals' => $meals,
            'categories' => $categories,
        ]);
    }

    /**
     * Public list of active restaurants for the landing page, most-ordered first.
     */
    public function featured(): JsonResponse
    {
        $restaurants = Restaurant::query()
            ->where('status', RestaurantStatus::Active)
            ->whereHas('settings')
            ->with('settings:id,restaurant_id,logo_url')
            ->withCount('orders')
            ->orderByDesc('orders_count')
            ->orderBy('name')
            ->limit(self::FEATURED_RESTAURANTS_LIMIT)
            ->get()
            ->map(fn (Restaurant $restaurant): array => [
                'id' => $restaurant->id,
                'name' => $restaurant->name,
                'slug' => $restaurant->slug,
                'logo_url' => $restaurant->settings?->logo_url,
            ]);

        return response()->json($restaurants);
    }
}

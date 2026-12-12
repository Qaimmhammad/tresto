<?php

namespace App\Http\Controllers\PlatformAdmin;

use App\Enums\BusinessType;
use App\Enums\RestaurantStatus;
use App\Enums\SubscriptionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\PlatformAdmin\StorePlatformRestaurantRequest;
use App\Models\Discount;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use App\Services\RestaurantDeletionService;
use App\Services\RestaurantRegistrationService;
use App\Services\SubscriptionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Platform-wide restaurant management. Every route is behind auth:sanctum + platform.admin.
 */
class PlatformRestaurantController extends Controller
{
    /** Orders in these statuses never produced revenue. */
    private const NON_REVENUE_ORDER_STATUSES = ['rejected', 'cancelled'];

    private const SORTABLE_COLUMNS = ['created_at', 'name', 'orders_count', 'revenue', 'last_order_at'];

    public function stats(): JsonResponse
    {
        $countBy = fn (string $column) => Restaurant::query()
            ->select($column, DB::raw('COUNT(*) as aggregate'))
            ->groupBy($column)
            ->pluck('aggregate', $column)
            ->map(fn ($count) => (int) $count);

        $revenueOrders = Order::whereNotIn('status', self::NON_REVENUE_ORDER_STATUSES);

        return response()->json([
            'data' => [
                'restaurants_count' => Restaurant::count(),
                'restaurants_by_status' => $countBy('status'),
                'restaurants_by_subscription_type' => $countBy('subscription_type'),
                'restaurants_by_business_type' => $countBy('business_type'),
                'temporarily_closed_count' => Restaurant::where('is_manually_closed', true)->count(),
                'new_restaurants_last_30_days' => Restaurant::where('created_at', '>=', now()->subDays(30))->count(),
                'staff_count' => User::whereNotNull('restaurant_id')->count(),
                'orders_count' => Order::count(),
                'orders_today' => Order::whereDate('created_at', today())->count(),
                'orders_last_30_days' => Order::where('created_at', '>=', now()->subDays(30))->count(),
                'revenue_total' => (int) (clone $revenueOrders)->sum('total_price'),
                'revenue_last_30_days' => (int) (clone $revenueOrders)->where('created_at', '>=', now()->subDays(30))->sum('total_price'),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(RestaurantStatus::class)],
            'subscription_type' => ['nullable', Rule::enum(SubscriptionType::class)],
            'business_type' => ['nullable', Rule::enum(BusinessType::class)],
            'sort' => ['nullable', Rule::in(self::SORTABLE_COLUMNS)],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:50'],
        ]);

        $query = Restaurant::query()
            ->with([
                'settings:id,restaurant_id,logo_url,title,primary_color',
                'admins:id,name,user_name,restaurant_id',
            ])
            ->withCount(['branches', 'meals', 'users as staff_count', 'orders'])
            ->withSum(['orders as revenue' => $this->revenueOrders(...)], 'total_price')
            ->withMax('orders as last_order_at', 'created_at')
            ->withDeliveryState();

        if (! empty($filters['search'])) {
            $term = '%'.mb_strtolower($filters['search']).'%';

            $query->where(function (Builder $query) use ($term) {
                $query->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(slug) LIKE ?', [$term])
                    ->orWhereHas('admins', fn (Builder $admins) => $admins->whereRaw('LOWER(user_name) LIKE ?', [$term]));
            });
        }

        foreach (['status', 'subscription_type', 'business_type'] as $column) {
            if (! empty($filters[$column])) {
                $query->where($column, $filters[$column]);
            }
        }

        $query->orderBy($filters['sort'] ?? 'created_at', $filters['direction'] ?? 'desc');

        $restaurants = $query->paginate($filters['per_page'] ?? 15)->withQueryString();

        $restaurants->getCollection()->each(function (Restaurant $restaurant) {
            $restaurant->revenue = (int) $restaurant->revenue;
        });

        return response()->json($restaurants);
    }

    public function show(Restaurant $restaurant): JsonResponse
    {
        $restaurant->load([
            'settings',
            'branches' => fn ($query) => $query->withCount(['tables', 'orders'])->orderBy('created_at'),
            'users' => fn ($query) => $query->with('branch:id,name')->orderBy('role')->orderBy('name'),
        ])->loadCount(['categories', 'meals', 'discounts', 'promoCodes']);

        $orders = $restaurant->orders();
        $revenueOrders = $restaurant->orders()->whereNotIn('status', self::NON_REVENUE_ORDER_STATUSES);
        $revenueOrdersCount = (clone $revenueOrders)->count();
        $revenue = (int) (clone $revenueOrders)->sum('total_price');

        return response()->json([
            'data' => [
                'restaurant' => $restaurant,
                'plan_usage' => $restaurant->planUsage(),
                'stats' => [
                    'orders_count' => (clone $orders)->count(),
                    'orders_today' => (clone $orders)->whereDate('created_at', today())->count(),
                    'orders_last_30_days' => (clone $orders)->where('created_at', '>=', now()->subDays(30))->count(),
                    'orders_by_status' => (clone $orders)
                        ->select('status', DB::raw('COUNT(*) as aggregate'))
                        ->groupBy('status')
                        ->pluck('aggregate', 'status')
                        ->map(fn ($count) => (int) $count),
                    'revenue_total' => $revenue,
                    'revenue_last_30_days' => (int) (clone $revenueOrders)->where('created_at', '>=', now()->subDays(30))->sum('total_price'),
                    'average_order_value' => $revenueOrdersCount > 0 ? intdiv($revenue, $revenueOrdersCount) : 0,
                    'last_order_at' => (clone $orders)->max('created_at'),
                    'tables_count' => $restaurant->branches->sum('tables_count'),
                    'active_discounts_count' => Discount::where('restaurant_id', $restaurant->id)->currentlyActive()->count(),
                    'active_promo_codes_count' => $restaurant->promoCodes()
                        ->where('is_active', true)
                        ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                        ->count(),
                ],
            ],
        ]);
    }

    public function store(StorePlatformRestaurantRequest $request, RestaurantRegistrationService $registration): JsonResponse
    {
        $data = $request->validated();

        $generatedPassword = empty($data['admin']['password']) ? Str::password(20) : null;
        $settings = $data['settings'] ?? [];

        $result = DB::transaction(function () use ($registration, $data, $generatedPassword, $settings) {
            $result = $registration->register(
                $data['restaurant'],
                [...$data['admin'], 'password' => $generatedPassword ?? $data['admin']['password']],
                [
                    'title' => $settings['title'] ?? $data['restaurant']['name'],
                    'subtitle' => $settings['subtitle'] ?? null,
                    'primary_color' => $settings['primary_color'] ?? '#B42318',
                    'secondary_color' => $settings['secondary_color'] ?? null,
                    // logo_url is NOT NULL in the schema; an empty string means "no logo".
                    'logo_url' => $settings['logo_url'] ?? '',
                ]
            );

            if (isset($data['restaurant']['status'])) {
                $result['restaurant']->changeStatus(RestaurantStatus::from($data['restaurant']['status']));
            }

            if (isset($data['restaurant']['subscription_type'])) {
                $result['restaurant']->changeSubscriptionType(SubscriptionType::from($data['restaurant']['subscription_type']));
            }

            return $result;
        });

        return response()->json([
            'message' => 'Restaurant created successfully.',
            'data' => [
                'restaurant' => $result['restaurant']->fresh(),
                'admin' => $result['admin'],
                // Only returned when the platform admin did not choose a password.
                'generated_password' => $generatedPassword,
            ],
        ], 201);
    }

    public function update(Request $request, Restaurant $restaurant): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'min:3', 'max:50'],
            'business_type' => ['sometimes', 'required', Rule::enum(BusinessType::class)],
        ]);

        // The slug is intentionally not editable so printed QR codes and shared links keep working.
        // The subscription has its own endpoint (updateSubscription) so every change is logged.
        $restaurant->update($validated);

        return response()->json(['data' => $restaurant->fresh()]);
    }

    /**
     * Changes only the subscription plan and its end date. Status and the manual open/close switch are untouched.
     * New limits apply immediately; on a downgrade existing data is kept, but nothing can be
     * created beyond the new plan's limits.
     */
    public function updateSubscription(Request $request, Restaurant $restaurant, SubscriptionService $subscriptions): JsonResponse
    {
        $validated = $request->validate([
            'subscription_type' => ['required', Rule::enum(SubscriptionType::class)],
            // End of the paid period (any time that day counts); empty means it does not expire.
            'subscription_expires_at' => ['nullable', 'date'],
        ]);

        $expiresAt = empty($validated['subscription_expires_at'])
            ? null
            // The date is a day in Iraq: the plan lasts until the end of that day, Baghdad time.
            : Carbon::parse($validated['subscription_expires_at'], 'Asia/Baghdad')->endOfDay()->utc();

        $subscriptions->change(
            $restaurant,
            SubscriptionType::from($validated['subscription_type']),
            $request->user(),
            $expiresAt
        );

        $restaurant->refresh();

        return response()->json([
            'message' => 'Subscription updated successfully.',
            'data' => [
                'restaurant' => $restaurant,
                'plan_usage' => $restaurant->planUsage(),
            ],
        ]);
    }

    public function updateStatus(Request $request, Restaurant $restaurant): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::enum(RestaurantStatus::class)],
        ]);

        $status = RestaurantStatus::from($validated['status']);

        DB::transaction(function () use ($restaurant, $status) {
            $restaurant->changeStatus($status);

            // Suspended / inactive restaurants' staff are signed out immediately.
            if (! $status->allowsOperation()) {
                $restaurant->revokeStaffTokens();
            }
        });

        return response()->json(['data' => $restaurant->fresh()]);
    }

    public function resetAdminPassword(Request $request, Restaurant $restaurant): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['nullable', 'string'],
        ]);

        $admin = $restaurant->admins()
            ->when($validated['user_id'] ?? null, fn ($query, $userId) => $query->whereKey($userId))
            ->orderBy('created_at')
            ->first();

        if (! $admin) {
            return response()->json(['message' => 'This restaurant has no matching admin account.'], 404);
        }

        $password = Str::password(20);

        DB::transaction(function () use ($admin, $password) {
            $admin->forceFill(['password' => Hash::make($password)])->save();
            $admin->tokens()->delete();
        });

        return response()->json([
            'message' => 'Admin password reset successfully.',
            'data' => [
                'user_name' => $admin->user_name,
                'password' => $password,
            ],
        ]);
    }

    public function destroy(Request $request, Restaurant $restaurant, RestaurantDeletionService $deletion): JsonResponse
    {
        $request->validate([
            'confirm_slug' => ['required', 'string', Rule::in([$restaurant->slug])],
        ], [
            'confirm_slug.in' => 'The confirmation does not match the restaurant slug.',
        ]);

        $deletion->delete($restaurant);

        return response()->json(['message' => 'Restaurant deleted successfully.']);
    }

    private function revenueOrders(Builder $query): void
    {
        $query->whereNotIn('status', self::NON_REVENUE_ORDER_STATUSES);
    }
}

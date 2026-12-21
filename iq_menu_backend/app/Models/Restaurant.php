<?php

namespace App\Models;

use App\Services\DiscountCalculator;
use App\Enums\BusinessType;
use App\Enums\OrderType;
use App\Enums\PlanResource;
use App\Enums\RestaurantStatus;
use App\Enums\RestaurantUnavailableReason;
use App\Enums\SubscriptionType;
use App\Exceptions\RestaurantUnavailableException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class Restaurant extends Model
{
    use HasUlids;

    protected $table = 'restaurants';

    /*
    | status, subscription_type and the manual-closure fields are deliberately NOT fillable:
    | they are only changed through explicit methods (platform admins / the restaurant admin's
    | open-close toggle), so request data can never mass-assign them.
    */
    protected $fillable = [
        'name',
        'slug',
        'business_type',
    ];

    protected $attributes = [
        'status' => 'active',
        'subscription_type' => 'free',
        'business_type' => 'restaurant',
        'is_manually_closed' => false,
        'discount_rounding' => 'up',
    ];

    protected $appends = [
        'availability',
        'allowed_order_types',
        'delivery_paused',
        'plan_features',
        'subscription',
    ];

    /** Free days a restaurant keeps its paid plan after the subscription end date. */
    public const SUBSCRIPTION_GRACE_DAYS = 3;

    /** How many days before the end date the dashboard starts warning the owner. */
    public const SUBSCRIPTION_WARNING_DAYS = 7;

    protected function casts(): array
    {
        return [
            'status' => RestaurantStatus::class,
            'subscription_type' => SubscriptionType::class,
            'business_type' => BusinessType::class,
            'is_manually_closed' => 'boolean',
            'manually_closed_at' => 'datetime',
            'subscription_expires_at' => 'datetime',
        ];
    }

    /**
     * The single place that decides whether the restaurant accepts orders right now.
     * Platform status always wins over the owner's manual open/close switch.
     * Scheduled business hours can be added here later as another reason.
     */
    public function orderUnavailableReason(): ?RestaurantUnavailableReason
    {
        return match (true) {
            $this->status === RestaurantStatus::Suspended => RestaurantUnavailableReason::Suspended,
            $this->status === RestaurantStatus::Inactive => RestaurantUnavailableReason::Inactive,
            $this->is_manually_closed => RestaurantUnavailableReason::TemporarilyClosed,
            default => null,
        };
    }

    public function acceptsOrders(): bool
    {
        return $this->orderUnavailableReason() === null;
    }

    /**
     * @throws RestaurantUnavailableException
     */
    public function ensureAcceptsOrders(): void
    {
        $reason = $this->orderUnavailableReason();

        if ($reason !== null) {
            throw new RestaurantUnavailableException($reason);
        }
    }

    /**
     * Exposed in every restaurant JSON payload so clients can show "closed" states.
     */
    protected function availability(): Attribute
    {
        return Attribute::get(fn () => [
            'accepts_orders' => $this->acceptsOrders(),
            'reason' => $this->orderUnavailableReason()?->value,
        ]);
    }

    /**
     * Order types the restaurant can take: what its business type supports AND what its plan allows
     * (e.g. cloud kitchens deliver only; dine-in needs a plan with tables).
     *
     * @return list<string>
     */
    public function acceptedOrderTypes(): array
    {
        $byPlan = array_map(fn (OrderType $type) => $type->value, $this->currentPlan()->allowedOrderTypes());

        return array_values(array_filter(
            array_map(fn (OrderType $type) => $type->value, $this->business_type->allowedOrderTypes()),
            fn (string $type) => in_array($type, $byPlan, true)
        ));
    }

    public function allowsOrderType(string $orderType): bool
    {
        return in_array($orderType, $this->acceptedOrderTypes(), true);
    }

    /**
     * Order types customers can use right now: acceptedOrderTypes(), without delivery while the
     * admin has switched delivery off in every branch.
     *
     * @return list<string>
     */
    public function availableOrderTypes(): array
    {
        $types = $this->acceptedOrderTypes();

        if (! $this->isDeliveryPaused()) {
            return $types;
        }

        return array_values(array_filter($types, fn (string $type) => $type !== OrderType::Delivery->value));
    }

    /**
     * True when the restaurant normally delivers (business type + plan) but delivery is switched
     * off in all of its branches, so customers can be told it is temporarily unavailable.
     */
    public function isDeliveryPaused(): bool
    {
        if (! in_array(OrderType::Delivery->value, $this->acceptedOrderTypes(), true)) {
            return false;
        }

        return $this->hasBranches() && ! $this->hasDeliveryBranch();
    }

    /** @var array{branches: bool, delivery: bool}|null */
    private ?array $deliveryBranchState = null;

    /**
     * Uses `has_delivery_branch` / `branches_exists` when a list query preloaded them
     * (see withDeliveryState()), otherwise one query per restaurant instance.
     */
    private function hasDeliveryBranch(): bool
    {
        if (array_key_exists('has_delivery_branch', $this->attributes)) {
            return (bool) $this->attributes['has_delivery_branch'];
        }

        return $this->deliveryBranchState()['delivery'];
    }

    private function hasBranches(): bool
    {
        if (array_key_exists('branches_exists', $this->attributes)) {
            return (bool) $this->attributes['branches_exists'];
        }

        return $this->deliveryBranchState()['branches'];
    }

    /**
     * @return array{branches: bool, delivery: bool}
     */
    private function deliveryBranchState(): array
    {
        if ($this->deliveryBranchState === null) {
            $counts = $this->branches()
                ->toBase()
                ->selectRaw('count(*) as total, sum(case when delivery_available then 1 else 0 end) as delivering')
                ->first();

            $this->deliveryBranchState = [
                'branches' => (int) ($counts->total ?? 0) > 0,
                'delivery' => (int) ($counts->delivering ?? 0) > 0,
            ];
        }

        return $this->deliveryBranchState;
    }

    /**
     * Preloads what availableOrderTypes() needs for a list of restaurants in the same query.
     *
     * @param  Builder<Restaurant>  $query
     */
    public function scopeWithDeliveryState(Builder $query): void
    {
        $query->withExists([
            'branches',
            'branches as has_delivery_branch' => fn (Builder $branches) => $branches->where('delivery_available', true),
        ]);
    }

    /**
     * Exposed as `allowed_order_types` in every restaurant JSON payload.
     */
    protected function allowedOrderTypes(): Attribute
    {
        return Attribute::get(fn () => $this->availableOrderTypes());
    }

    /**
     * Exposed as `delivery_paused`: delivery is normally offered but switched off in every branch.
     */
    protected function deliveryPaused(): Attribute
    {
        return Attribute::get(fn () => $this->isDeliveryPaused());
    }

    /**
     * The plan's capabilities and limits (no database queries), read by the frontend instead of
     * duplicating them. Usage counts are added separately where needed (see planUsage()).
     */
    protected function planFeatures(): Attribute
    {
        return Attribute::get(function () {
            $plan = $this->currentPlan();

            return [
                'allows_management' => $plan->allowsManagement(),
                'allows_tables' => $plan->allowsTables(),
                'meals_limit' => $plan->limit(PlanResource::Meals),
                'branches_limit' => $plan->limit(PlanResource::Branches),
            ];
        });
    }

    /**
     * The plan the restaurant can use right now. `subscription_type` is the plan it paid for; once
     * the end date and the free grace days after it have passed, it falls back to the free plan
     * (read-only) until a platform admin renews it. Every plan check must go through here.
     */
    public function currentPlan(): SubscriptionType
    {
        $graceEndsAt = $this->subscriptionGraceEndsAt();

        if ($graceEndsAt !== null && now()->greaterThanOrEqualTo($graceEndsAt)) {
            return SubscriptionType::Free;
        }

        return $this->subscription_type;
    }

    public function subscriptionGraceEndsAt(): ?Carbon
    {
        if ($this->subscription_type === SubscriptionType::Free || $this->subscription_expires_at === null) {
            return null;
        }

        return $this->subscription_expires_at->copy()->addDays(self::SUBSCRIPTION_GRACE_DAYS);
    }

    /**
     * Where the paid subscription stands, for the dashboard warning and the subscription page:
     * none (free or no end date), active, expiring_soon, grace (ended, free extra days) or expired.
     */
    public function subscriptionState(): string
    {
        $expiresAt = $this->subscription_expires_at;
        $graceEndsAt = $this->subscriptionGraceEndsAt();

        return match (true) {
            $graceEndsAt === null => 'none',
            now()->greaterThanOrEqualTo($graceEndsAt) => 'expired',
            now()->greaterThanOrEqualTo($expiresAt) => 'grace',
            now()->addDays(self::SUBSCRIPTION_WARNING_DAYS)->greaterThanOrEqualTo($expiresAt) => 'expiring_soon',
            default => 'active',
        };
    }

    /**
     * Exposed as `subscription` in every restaurant JSON payload.
     */
    protected function subscription(): Attribute
    {
        return Attribute::get(fn () => [
            'plan' => $this->subscription_type->value,
            'current_plan' => $this->currentPlan()->value,
            'expires_at' => $this->subscription_expires_at?->toIso8601String(),
            'grace_ends_at' => $this->subscriptionGraceEndsAt()?->toIso8601String(),
            'grace_days' => self::SUBSCRIPTION_GRACE_DAYS,
            'state' => $this->subscriptionState(),
        ]);
    }

    /**
     * @return array{meals: int, branches: int}
     */
    public function planUsage(): array
    {
        return [
            'meals' => $this->meals()->count(),
            'branches' => $this->branches()->count(),
        ];
    }

    /**
     * Restaurant admin's manual temporary open/close switch.
     */
    /** The owner's chosen discount rounding to 250 IQD: "up" (default) or "down". */
    public function discountRounding(): string
    {
        return $this->discount_rounding === DiscountCalculator::ROUND_DOWN
            ? DiscountCalculator::ROUND_DOWN
            : DiscountCalculator::ROUND_UP;
    }

    public function setManuallyClosed(bool $closed): void
    {
        $this->forceFill([
            'is_manually_closed' => $closed,
            'manually_closed_at' => $closed ? now() : null,
        ])->save();
    }

    /**
     * Platform admin only.
     */
    public function changeStatus(RestaurantStatus $status): void
    {
        $this->forceFill(['status' => $status])->save();
    }

    /**
     * Platform admin only.
     */
    public function changeSubscriptionType(SubscriptionType $subscriptionType, ?Carbon $expiresAt = null): void
    {
        $this->forceFill([
            'subscription_type' => $subscriptionType,
            // The free plan never expires.
            'subscription_expires_at' => $subscriptionType === SubscriptionType::Free ? null : $expiresAt,
        ])->save();
    }

    /**
     * Build a URL slug from the restaurant name that is never empty and not used by another restaurant
     * (e.g. "mtaam-alryf", then "mtaam-alryf-2", ...). Pass $ignoreId when renaming so the
     * restaurant's own current slug does not count as taken.
     */
    public static function generateUniqueSlug(string $name, ?string $ignoreId = null): string
    {
        $baseSlug = Str::slug($name) ?: 'restaurant-'.Str::lower(Str::random(6));

        $slug = $baseSlug;
        $suffix = 2;

        while (static::where('slug', $slug)
            ->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists()) {
            $slug = "{$baseSlug}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }

    public function branches(): HasMany
    {
        // This will expect a "restaurant_id" column in the branches table
        return $this->hasMany(Branch::class);
    }

    public function users(): HasMany
    {
        // This will expect a "restaurant_id" column in the users table
        return $this->hasMany(User::class);
    }

    public function admins(): HasMany
    {
        return $this->users()->where('role', 'admin');
    }

    /**
     * Signs every staff member of this restaurant out (used on suspension, deactivation and deletion).
     */
    public function revokeStaffTokens(): void
    {
        PersonalAccessToken::query()
            ->where('tokenable_type', User::class)
            ->whereIn('tokenable_id', $this->users()->select('id'))
            ->delete();
    }

    public function settings(): HasOne
    {
        return $this->hasOne(RestaurantSetting::class);
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    public function meals(): HasMany
    {
        return $this->hasMany(Meal::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function discounts(): HasMany
    {
        return $this->hasMany(Discount::class);
    }

    public function promoCodes(): HasMany
    {
        return $this->hasMany(PromoCode::class);
    }
}

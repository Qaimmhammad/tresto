<?php

namespace App\Services;

use App\Enums\PlanResource;
use App\Exceptions\PlanLimitReachedException;
use App\Models\Restaurant;
use Closure;
use Illuminate\Support\Facades\DB;

/**
 * Creates plan-limited resources (meals, branches) without ever exceeding the plan limit.
 */
class PlanLimitService
{
    /**
     * Runs $create inside a transaction that locks the restaurant row, so two concurrent
     * requests cannot both pass the limit check.
     *
     * @template T
     *
     * @param  Closure(Restaurant): T  $create
     * @return T
     *
     * @throws PlanLimitReachedException
     */
    public function createWithinLimit(string $restaurantId, PlanResource $resource, Closure $create): mixed
    {
        return DB::transaction(function () use ($restaurantId, $resource, $create) {
            $restaurant = Restaurant::whereKey($restaurantId)->lockForUpdate()->firstOrFail();

            $this->ensureCanCreate($restaurant, $resource);

            return $create($restaurant);
        });
    }

    /**
     * @throws PlanLimitReachedException
     */
    public function ensureCanCreate(Restaurant $restaurant, PlanResource $resource): void
    {
        $limit = $restaurant->subscription_type->limit($resource);

        if ($limit === null) {
            return;
        }

        $current = match ($resource) {
            PlanResource::Meals => $restaurant->meals()->count(),
            PlanResource::Branches => $restaurant->branches()->count(),
        };

        if ($current >= $limit) {
            throw new PlanLimitReachedException($resource, $limit, $restaurant->subscription_type);
        }
    }
}

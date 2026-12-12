<?php

namespace App\Services;

use App\Enums\SubscriptionType;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

/**
 * The only way a platform admin changes a restaurant's plan, so every change is logged.
 */
class SubscriptionService
{
    /**
     * @param  Carbon|null  $expiresAt  End of the paid period (null: does not expire). Ignored for the free plan.
     */
    public function change(Restaurant $restaurant, SubscriptionType $newPlan, User $changedBy, ?Carbon $expiresAt = null): void
    {
        $previousPlan = $restaurant->subscription_type;
        $previousExpiry = $restaurant->subscription_expires_at;

        // Only the plan and its end date are written: status and the manual open/close state stay as they are.
        $restaurant->changeSubscriptionType($newPlan, $expiresAt);

        Log::info('Restaurant subscription changed.', [
            'restaurant_id' => $restaurant->id,
            'previous_plan' => $previousPlan->value,
            'new_plan' => $newPlan->value,
            'previous_expires_at' => $previousExpiry?->toIso8601String(),
            'new_expires_at' => $restaurant->subscription_expires_at?->toIso8601String(),
            'changed_by_id' => $changedBy->id,
            'changed_by_user_name' => $changedBy->user_name,
            'changed_at' => now()->toIso8601String(),
        ]);
    }
}

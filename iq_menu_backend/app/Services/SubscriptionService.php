<?php

namespace App\Services;

use App\Enums\SubscriptionType;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Support\Facades\Log;

/**
 * The only way a platform admin changes a restaurant's plan, so every change is logged.
 */
class SubscriptionService
{
    public function change(Restaurant $restaurant, SubscriptionType $newPlan, User $changedBy): void
    {
        $previousPlan = $restaurant->subscription_type;

        // Only subscription_type is written: status and the manual open/close state stay as they are.
        $restaurant->changeSubscriptionType($newPlan);

        Log::info('Restaurant subscription changed.', [
            'restaurant_id' => $restaurant->id,
            'previous_plan' => $previousPlan->value,
            'new_plan' => $newPlan->value,
            'changed_by_id' => $changedBy->id,
            'changed_by_user_name' => $changedBy->user_name,
            'changed_at' => now()->toIso8601String(),
        ]);
    }
}

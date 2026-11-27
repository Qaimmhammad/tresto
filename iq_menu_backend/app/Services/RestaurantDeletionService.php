<?php

namespace App\Services;

use App\Models\Restaurant;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Permanently deletes a restaurant with all of its data and uploaded images.
 */
class RestaurantDeletionService
{
    public function __construct(
        private ObjectStorageService $storage
    ) {}

    public function delete(Restaurant $restaurant): void
    {
        $restaurant->loadMissing('settings');

        $imageUrls = array_filter([
            $restaurant->settings?->logo_url,
            $restaurant->settings?->hero_image_url,
            ...$restaurant->meals()->pluck('image_url')->all(),
        ]);

        DB::transaction(function () use ($restaurant) {
            // Tokens are polymorphic (no foreign key), so they would survive the cascade.
            $restaurant->revokeStaffTokens();

            // Branches, users, settings, categories, meals, tables, orders, discounts and
            // promo codes are removed by the database's cascading foreign keys.
            $restaurant->delete();
        });

        // Image cleanup is best effort: a storage failure must not undo the deletion.
        foreach (array_unique($imageUrls) as $url) {
            try {
                $this->storage->deleteByUrl($url);
            } catch (Throwable $exception) {
                Log::warning('Failed to delete restaurant image.', [
                    'restaurant_id' => $restaurant->id,
                    'url' => $url,
                    'error' => $exception->getMessage(),
                ]);
            }
        }
    }
}

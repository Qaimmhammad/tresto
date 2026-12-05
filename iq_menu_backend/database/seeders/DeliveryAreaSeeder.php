<?php

namespace Database\Seeders;

use App\Models\DeliveryArea;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Loads database/data/delivery-areas.json ({district: [neighborhoods...]}) in the file's order.
 * Runs only on an empty table: after that, platform admins own the list (renames, order, deletes)
 * and running the seeder again must not bring back or reorder anything.
 */
class DeliveryAreaSeeder extends Seeder
{
    public function run(): void
    {
        if (DeliveryArea::exists()) {
            $this->command?->info('Delivery areas already exist; nothing seeded.');

            return;
        }

        $path = database_path('data/delivery-areas.json');
        $districts = json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);

        if (! is_array($districts)) {
            throw new RuntimeException("Invalid delivery areas file: {$path}");
        }

        DB::transaction(function () use ($districts) {
            $districtOrder = 0;

            foreach ($districts as $districtName => $neighborhoods) {
                $district = $this->upsert(null, (string) $districtName, ++$districtOrder);

                foreach (array_values($neighborhoods) as $index => $neighborhoodName) {
                    $this->upsert($district->id, (string) $neighborhoodName, $index + 1);
                }
            }
        });
    }

    private function upsert(?string $parentId, string $name, int $sortOrder): DeliveryArea
    {
        $area = DeliveryArea::firstOrCreate(
            ['parent_id' => $parentId, 'name' => trim($name)],
            ['sort_order' => $sortOrder],
        );

        if ($area->sort_order !== $sortOrder) {
            $area->update(['sort_order' => $sortOrder]);
        }

        return $area;
    }
}

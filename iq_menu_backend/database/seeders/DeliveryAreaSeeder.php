<?php

namespace Database\Seeders;

use App\Services\DeliveryAreaImporter;
use Illuminate\Database\Seeder;

/**
 * Seeds the shared delivery-area catalog. Same code path as `php artisan delivery-areas:import`.
 */
class DeliveryAreaSeeder extends Seeder
{
    public function run(DeliveryAreaImporter $importer): void
    {
        foreach (glob(database_path('data/delivery-areas/*.php')) as $file) {
            $importer->importFile($file);
        }
    }
}

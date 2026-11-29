<?php

namespace App\Console\Commands;

use App\Services\DeliveryAreaImporter;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('delivery-areas:import
    {file?* : Catalog files to import (defaults to every file in database/data/delivery-areas)}')]
#[Description('Import the shared delivery-area catalog (safe to run repeatedly; never touches branch settings)')]
class ImportDeliveryAreas extends Command
{
    public function handle(DeliveryAreaImporter $importer): int
    {
        $files = $this->argument('file') ?: glob(database_path('data/delivery-areas/*.php'));

        foreach ($files as $file) {
            $counts = $importer->importFile($file);

            $this->info(sprintf(
                '%s: %d created, %d updated, %d unchanged',
                basename($file),
                $counts['created'],
                $counts['updated'],
                $counts['unchanged'],
            ));
        }

        return self::SUCCESS;
    }
}

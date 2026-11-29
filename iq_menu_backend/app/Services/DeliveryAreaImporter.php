<?php

namespace App\Services;

use App\Models\DeliveryArea;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Imports catalog files from database/data/delivery-areas. Repeatable and non-destructive:
 *  - rows are matched by their stable slug;
 *  - new rows are created; rows still "pending" are refreshed from the file (names, parent,
 *    provenance, status), so improved research can be re-imported;
 *  - rows a platform admin already reviewed (verified / rejected) are never changed;
 *  - nothing is deleted and branch delivery settings are never touched.
 */
class DeliveryAreaImporter
{
    /**
     * @return array{created: int, updated: int, unchanged: int}
     */
    public function importFile(string $path): array
    {
        if (! is_file($path)) {
            throw new InvalidArgumentException("Delivery area file not found: {$path}");
        }

        /** @var list<array<string, mixed>> $rows */
        $rows = require $path;

        return $this->import($rows);
    }

    /**
     * @param  list<array<string, mixed>>  $rows  Ordered so each parent comes before its children.
     * @return array{created: int, updated: int, unchanged: int}
     */
    public function import(array $rows): array
    {
        $counts = ['created' => 0, 'updated' => 0, 'unchanged' => 0];

        DB::transaction(function () use ($rows, &$counts) {
            foreach ($rows as $row) {
                $attributes = $this->attributes($row);
                $area = DeliveryArea::where('slug', $row['slug'])->first();

                if (! $area) {
                    DeliveryArea::create(['slug' => $row['slug'], ...$attributes]);
                    $counts['created']++;

                    continue;
                }

                if ($area->verification_status !== DeliveryArea::STATUS_PENDING) {
                    $counts['unchanged']++;

                    continue;
                }

                $area->fill($attributes);

                if ($area->isDirty()) {
                    $area->save();
                    $counts['updated']++;
                } else {
                    $counts['unchanged']++;
                }
            }
        });

        return $counts;
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function attributes(array $row): array
    {
        foreach (['slug', 'type', 'name_ar', 'verification_status'] as $key) {
            if (empty($row[$key])) {
                throw new InvalidArgumentException("Delivery area row is missing '{$key}'.");
            }
        }

        if (! in_array($row['type'], DeliveryArea::TYPES, true)) {
            throw new InvalidArgumentException("Unknown delivery area type '{$row['type']}' ({$row['slug']}).");
        }

        if (! in_array($row['verification_status'], DeliveryArea::STATUSES, true)) {
            throw new InvalidArgumentException("Unknown verification status '{$row['verification_status']}' ({$row['slug']}).");
        }

        $parentId = null;

        if (! empty($row['parent'])) {
            $parentId = DeliveryArea::where('slug', $row['parent'])->value('id');

            if (! $parentId) {
                throw new InvalidArgumentException("Parent '{$row['parent']}' of '{$row['slug']}' must be imported first.");
            }
        }

        return [
            'parent_id' => $parentId,
            'type' => $row['type'],
            'name_ar' => self::normalizeArabic($row['name_ar']),
            'name_en' => isset($row['name_en']) ? trim($row['name_en']) : null,
            'verification_status' => $row['verification_status'],
            'source' => $row['source'] ?? null,
            'source_reference' => $row['source_reference'] ?? null,
            'review_notes' => $row['review_notes'] ?? null,
            'is_active' => $row['is_active'] ?? true,
        ];
    }

    /**
     * Persian kaf/yeh → Arabic, no tatweel, single spaces, so Arabic search finds every entry.
     */
    public static function normalizeArabic(string $name): string
    {
        $name = str_replace(['ک', 'ی', 'ـ'], ['ك', 'ي', ''], $name);

        return trim((string) preg_replace('/\s+/u', ' ', $name));
    }
}

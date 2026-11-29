<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\DeliveryArea;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Resolves a branch's delivery coverage and fee for catalog areas.
 *
 * Rules (the same code serves the checkout tree, the admin tree and order creation, so they can
 * never disagree):
 *  - Only published areas (verified + active) whose whole ancestor chain is published and ends at
 *    an enabled governorate exist for delivery.
 *  - An area is selectable when it is below governorate level and has no published children, so
 *    customers can't pick a parent to bypass a more specific child price or a disabled child.
 *  - The nearest explicit branch setting, starting from the area itself and walking up, decides:
 *    disabled â†’ no delivery, enabled â†’ its fee. No setting anywhere â†’ no delivery.
 */
class DeliveryCoverageService
{
    /**
     * Per-call cache of the catalog. Reset at the start of every public entry point because
     * Laravel reuses controller instances (and so this service) across requests in one process.
     *
     * @var Collection<string, DeliveryArea>|null
     */
    private ?Collection $catalog = null;

    /** @var array<string, list<string>>|null */
    private ?array $childrenByParent = null;

    /**
     * The order-time check. Returns the area and the fee to charge, or fails validation.
     *
     * @return array{area: DeliveryArea, delivery_fee: int}
     *
     * @throws ValidationException
     */
    public function resolve(Branch $branch, string $areaId): array
    {
        $this->forgetCatalog();
        $catalog = $this->catalog();
        $area = $catalog->get($areaId);

        if (! $area) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'The selected delivery area is not available.',
            ]);
        }

        if (! $this->isSelectable($area)) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'Please choose a more specific delivery area.',
            ]);
        }

        $effective = $this->effectiveSetting($area, $this->settingsFor($branch));

        if (! $effective || ! $effective['is_enabled']) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'This branch does not deliver to the selected area.',
            ]);
        }

        return ['area' => $area, 'delivery_fee' => $effective['delivery_fee']];
    }

    /**
     * What the customer can pick: only branches of the tree that lead to a deliverable area.
     *
     * @return list<array<string, mixed>>
     */
    public function customerTree(Branch $branch): array
    {
        $this->forgetCatalog();
        $settings = $this->settingsFor($branch);

        $build = function (string $id) use (&$build, $settings): ?array {
            $area = $this->catalog()->get($id);
            $childIds = $this->childrenByParent()[$id] ?? [];

            if ($childIds === []) {
                $effective = $this->isSelectable($area) ? $this->effectiveSetting($area, $settings) : null;

                if (! $effective || ! $effective['is_enabled']) {
                    return null;
                }

                return [...$this->describe($area), 'delivery_fee' => $effective['delivery_fee'], 'children' => []];
            }

            $children = array_values(array_filter(array_map($build, $childIds)));

            return $children === [] ? null : [...$this->describe($area), 'delivery_fee' => null, 'children' => $children];
        };

        return array_values(array_filter(array_map($build, $this->rootIds())));
    }

    /**
     * The full published tree with each area's explicit setting and effective result, for the
     * restaurant dashboard.
     *
     * @return list<array<string, mixed>>
     */
    public function adminTree(Branch $branch): array
    {
        $this->forgetCatalog();
        $settings = $this->settingsFor($branch);

        $build = function (string $id) use (&$build, $settings): array {
            $area = $this->catalog()->get($id);
            $setting = $settings->get($id);
            $effective = $this->effectiveSetting($area, $settings);

            return [
                ...$this->describe($area),
                'selectable' => $this->isSelectable($area),
                'setting' => $setting ? [
                    'is_enabled' => $setting->is_enabled,
                    'delivery_fee' => $setting->delivery_fee,
                ] : null,
                'effective' => $effective ? [
                    'is_enabled' => $effective['is_enabled'],
                    'delivery_fee' => $effective['delivery_fee'],
                    'inherited_from' => $effective['area_id'] === $id ? null : [
                        'id' => $effective['area_id'],
                        'name_ar' => $this->catalog()->get($effective['area_id'])->name_ar,
                    ],
                ] : null,
                'children' => array_map($build, $this->childrenByParent()[$id] ?? []),
            ];
        };

        return array_map($build, $this->rootIds());
    }

    /**
     * Whether a branch may store a setting for this area (it must be a usable catalog entry).
     */
    public function isConfigurable(DeliveryArea $area): bool
    {
        $this->forgetCatalog();

        return $this->catalog()->has($area->id);
    }

    private function isSelectable(DeliveryArea $area): bool
    {
        return $area->type !== 'governorate' && ($this->childrenByParent()[$area->id] ?? []) === [];
    }

    private function forgetCatalog(): void
    {
        $this->catalog = null;
        $this->childrenByParent = null;
    }

    /**
     * Nearest explicit setting from the area upwards.
     *
     * @param  Collection<string, BranchDeliveryArea>  $settings
     * @return array{area_id: string, is_enabled: bool, delivery_fee: int}|null
     */
    private function effectiveSetting(DeliveryArea $area, Collection $settings): ?array
    {
        $current = $area;

        while ($current) {
            $setting = $settings->get($current->id);

            if ($setting) {
                return [
                    'area_id' => $current->id,
                    'is_enabled' => $setting->is_enabled,
                    'delivery_fee' => $setting->delivery_fee,
                ];
            }

            $current = $current->parent_id ? $this->catalog()->get($current->parent_id) : null;
        }

        return null;
    }

    /**
     * @return Collection<string, BranchDeliveryArea>
     */
    private function settingsFor(Branch $branch): Collection
    {
        return BranchDeliveryArea::where('branch_id', $branch->id)->get()->keyBy('delivery_area_id');
    }

    /**
     * Published areas whose full ancestor chain is published and reaches an enabled governorate.
     *
     * @return Collection<string, DeliveryArea>
     */
    private function catalog(): Collection
    {
        if ($this->catalog !== null) {
            return $this->catalog;
        }

        $published = DeliveryArea::published()->orderBy('name_ar')->get()->keyBy('id');
        $governorates = config('delivery.governorates', []);
        $reachable = [];

        $isReachable = function (DeliveryArea $area, int $depth = 0) use (&$isReachable, &$reachable, $published, $governorates): bool {
            if (array_key_exists($area->id, $reachable)) {
                return $reachable[$area->id];
            }

            // Depth guard against an accidental parent cycle in the catalog.
            if ($depth > 20) {
                return false;
            }

            if ($area->parent_id === null) {
                return $reachable[$area->id] = $area->type === 'governorate' && in_array($area->slug, $governorates, true);
            }

            $parent = $published->get($area->parent_id);

            return $reachable[$area->id] = $parent !== null && $isReachable($parent, $depth + 1);
        };

        return $this->catalog = $published->filter(fn (DeliveryArea $area) => $isReachable($area));
    }

    /**
     * @return array<string, list<string>>
     */
    private function childrenByParent(): array
    {
        if ($this->childrenByParent !== null) {
            return $this->childrenByParent;
        }

        $map = [];

        foreach ($this->catalog() as $area) {
            if ($area->parent_id !== null) {
                $map[$area->parent_id][] = $area->id;
            }
        }

        return $this->childrenByParent = $map;
    }

    /**
     * @return list<string>
     */
    private function rootIds(): array
    {
        return $this->catalog()->whereNull('parent_id')->keys()->values()->all();
    }

    /**
     * @return array{id: string, name_ar: string, name_en: ?string, type: string}
     */
    private function describe(DeliveryArea $area): array
    {
        return [
            'id' => $area->id,
            'name_ar' => $area->name_ar,
            'name_en' => $area->name_en,
            'type' => $area->type,
        ];
    }
}

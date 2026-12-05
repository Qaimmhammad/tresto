<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\DeliveryArea;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * A branch's delivery coverage and fees. The same rule serves the checkout list, the dashboard and
 * order creation, so they can never disagree:
 *
 *  - Customers pick a neighborhood, never a district.
 *  - The neighborhood's own setting wins: enabled → its fee, disabled → no delivery there.
 *  - Otherwise the district's enabled setting applies to it (inheritance).
 *  - No setting on either → no delivery.
 */
class DeliveryCoverageService
{
    /**
     * Order-time check: the neighborhood and the fee to charge, or a validation error.
     *
     * @return array{area: DeliveryArea, delivery_fee: int}
     *
     * @throws ValidationException
     */
    public function resolve(Branch $branch, string $areaId): array
    {
        $area = DeliveryArea::with('parent')->find($areaId);

        if (! $area) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'The selected delivery area is not available.',
            ]);
        }

        if ($area->isDistrict()) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'Please choose a neighborhood.',
            ]);
        }

        $fee = $this->effectiveFee($area, $this->settingsFor($branch));

        if ($fee === null) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'This branch does not deliver to the selected area.',
            ]);
        }

        return ['area' => $area, 'delivery_fee' => $fee];
    }

    /**
     * What a customer can pick: districts that have at least one deliverable neighborhood, each with
     * only those neighborhoods and their fee.
     *
     * @return list<array{id: string, name: string, neighborhoods: list<array{id: string, name: string, delivery_fee: int}>}>
     */
    public function customerList(Branch $branch): array
    {
        $settings = $this->settingsFor($branch);

        if ($settings->isEmpty()) {
            return [];
        }

        $list = [];

        foreach ($this->districts() as $district) {
            $neighborhoods = [];

            foreach ($district->children as $neighborhood) {
                $neighborhood->setRelation('parent', $district);
                $fee = $this->effectiveFee($neighborhood, $settings);

                if ($fee !== null) {
                    $neighborhoods[] = ['id' => $neighborhood->id, 'name' => $neighborhood->name, 'delivery_fee' => $fee];
                }
            }

            if ($neighborhoods !== []) {
                $list[] = ['id' => $district->id, 'name' => $district->name, 'neighborhoods' => $neighborhoods];
            }
        }

        return $list;
    }

    /**
     * Dashboard: every district and neighborhood with this branch's own setting (null = none).
     *
     * @return list<array<string, mixed>>
     */
    public function settingsList(Branch $branch): array
    {
        $settings = $this->settingsFor($branch);
        $describe = fn (DeliveryArea $area) => [
            'id' => $area->id,
            'name' => $area->name,
            'setting' => ($setting = $settings->get($area->id)) ? [
                'is_enabled' => $setting->is_enabled,
                'delivery_fee' => $setting->delivery_fee,
            ] : null,
        ];

        return $this->districts()
            ->map(fn (DeliveryArea $district) => [
                ...$describe($district),
                'neighborhoods' => $district->children->map($describe)->values()->all(),
            ])
            ->values()
            ->all();
    }

    /**
     * Fee for a neighborhood, or null when the branch doesn't deliver there.
     *
     * @param  Collection<string, BranchDeliveryArea>  $settings
     */
    private function effectiveFee(DeliveryArea $neighborhood, Collection $settings): ?int
    {
        $own = $settings->get($neighborhood->id);

        if ($own) {
            if (! $own->is_enabled) {
                return null;
            }

            return $own->delivery_fee ?? $this->districtFee($neighborhood, $settings);
        }

        return $this->districtFee($neighborhood, $settings);
    }

    /**
     * @param  Collection<string, BranchDeliveryArea>  $settings
     */
    private function districtFee(DeliveryArea $neighborhood, Collection $settings): ?int
    {
        $district = $settings->get((string) $neighborhood->parent_id);

        return $district && $district->is_enabled ? (int) $district->delivery_fee : null;
    }

    /**
     * @return Collection<string, BranchDeliveryArea>
     */
    private function settingsFor(Branch $branch): Collection
    {
        return BranchDeliveryArea::where('branch_id', $branch->id)->get()->keyBy('delivery_area_id');
    }

    /**
     * @return Collection<int, DeliveryArea>
     */
    private function districts(): Collection
    {
        return DeliveryArea::districts()->with('children')->get();
    }
}

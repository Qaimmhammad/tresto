<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\DeliveryArea;
use App\Services\DeliveryCoverageService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DeliveryAreaController extends Controller
{
    use AuthorizesRequests;

    public const MAX_DELIVERY_FEE = 1_000_000;

    public function __construct(
        private DeliveryCoverageService $coverage
    ) {}

    /**
     * Public: districts and neighborhoods this branch delivers to, with each neighborhood's fee.
     */
    public function customerList(Branch $branch): JsonResponse
    {
        return response()->json([
            'data' => $this->coverage->customerList($branch),
        ]);
    }

    /**
     * Dashboard: every area with this branch's own settings.
     */
    public function branchSettings(Branch $branch): JsonResponse
    {
        $this->authorize('updateDelivery', $branch);

        return response()->json([
            'data' => $this->coverage->settingsList($branch),
        ]);
    }

    /**
     * Dashboard: replaces all of the branch's area settings in one go (the page saves everything
     * at once). Areas left out have no setting afterwards.
     *
     *  - district, enabled: delivers to all its neighborhoods at delivery_fee (required);
     *  - neighborhood, enabled: own delivery_fee (required);
     *  - neighborhood, disabled: skipped even though its district is enabled.
     */
    public function replaceBranchSettings(Request $request, Branch $branch): JsonResponse
    {
        $this->authorize('updateDelivery', $branch);

        $validated = $request->validate([
            'areas' => ['present', 'array', 'max:2000'],
            'areas.*.delivery_area_id' => ['required', 'ulid', 'distinct'],
            'areas.*.is_enabled' => ['required', 'boolean'],
            'areas.*.delivery_fee' => ['nullable', 'required_if_accepted:areas.*.is_enabled', 'integer', 'min:0', 'max:'.self::MAX_DELIVERY_FEE],
        ]);

        $rows = collect($validated['areas']);
        $areas = DeliveryArea::whereIn('id', $rows->pluck('delivery_area_id'))->get()->keyBy('id');

        if ($areas->count() !== $rows->count()) {
            throw ValidationException::withMessages([
                'areas' => 'One of the selected areas no longer exists.',
            ]);
        }

        DB::transaction(function () use ($branch, $rows, $areas) {
            BranchDeliveryArea::where('branch_id', $branch->id)->delete();

            foreach ($rows as $row) {
                $isEnabled = (bool) $row['is_enabled'];

                // A switched-off district means "no setting": its neighborhoods have nothing to inherit.
                if (! $isEnabled && $areas->get($row['delivery_area_id'])->isDistrict()) {
                    continue;
                }

                BranchDeliveryArea::create([
                    'branch_id' => $branch->id,
                    'delivery_area_id' => $row['delivery_area_id'],
                    'is_enabled' => $isEnabled,
                    'delivery_fee' => $isEnabled ? (int) $row['delivery_fee'] : null,
                ]);
            }
        });

        return response()->json([
            'message' => 'Delivery settings saved.',
            'data' => $this->coverage->settingsList($branch),
        ]);
    }
}

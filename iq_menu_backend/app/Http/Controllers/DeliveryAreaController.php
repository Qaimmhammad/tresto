<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\DeliveryArea;
use App\Services\DeliveryCoverageService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class DeliveryAreaController extends Controller
{
    use AuthorizesRequests;

    public const MAX_DELIVERY_FEE = 1_000_000;

    public function __construct(
        private DeliveryCoverageService $coverage
    ) {}

    /**
     * Public: the areas this branch delivers to, as a tree, with each selectable area's fee.
     */
    public function customerTree(Branch $branch): JsonResponse
    {
        return response()->json([
            'data' => $this->coverage->customerTree($branch),
        ]);
    }

    /**
     * Dashboard: the whole published catalog with this branch's settings and effective prices.
     */
    public function branchSettings(Branch $branch): JsonResponse
    {
        $this->authorize('update', $branch);

        return response()->json([
            'data' => $this->coverage->adminTree($branch),
        ]);
    }

    /**
     * Dashboard: create or replace the branch's explicit setting for one area. Settings on other
     * areas (e.g. child price overrides) are never touched.
     */
    public function updateBranchSetting(Request $request, Branch $branch, DeliveryArea $deliveryArea): JsonResponse
    {
        $this->authorize('update', $branch);

        $validated = $request->validate([
            'is_enabled' => ['required', 'boolean'],
            'delivery_fee' => ['required_if_accepted:is_enabled', 'nullable', 'integer', 'min:0', 'max:'.self::MAX_DELIVERY_FEE],
        ]);

        $this->ensureConfigurable($deliveryArea);

        $isEnabled = (bool) $validated['is_enabled'];

        $setting = BranchDeliveryArea::updateOrCreate(
            ['branch_id' => $branch->id, 'delivery_area_id' => $deliveryArea->id],
            ['is_enabled' => $isEnabled, 'delivery_fee' => $isEnabled ? (int) $validated['delivery_fee'] : 0],
        );

        return response()->json([
            'message' => 'Delivery setting saved.',
            'data' => $setting,
        ]);
    }

    /**
     * Dashboard: remove the explicit setting so the area inherits from its parent again.
     */
    public function destroyBranchSetting(Branch $branch, DeliveryArea $deliveryArea): JsonResponse
    {
        $this->authorize('update', $branch);

        BranchDeliveryArea::where('branch_id', $branch->id)
            ->where('delivery_area_id', $deliveryArea->id)
            ->delete();

        return response()->json([
            'message' => 'Delivery setting removed.',
        ]);
    }

    private function ensureConfigurable(DeliveryArea $deliveryArea): void
    {
        if (! $this->coverage->isConfigurable($deliveryArea)) {
            throw ValidationException::withMessages([
                'delivery_area_id' => 'This area is not available in the delivery catalog.',
            ]);
        }
    }
}

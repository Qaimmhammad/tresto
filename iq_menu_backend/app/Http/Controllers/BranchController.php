<?php

namespace App\Http\Controllers;

use App\Enums\PlanResource;
use App\Http\Requests\StoreBranchRequest;
use App\Http\Requests\UpdateBranchDeliveryRequest;
use App\Http\Requests\UpdateBranchRequest;
use App\Models\Branch;
use App\Models\Restaurant;
use App\Services\PlanLimitService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    use AuthorizesRequests;

    public function index(string $slug): JsonResponse
    {
        $restaurant = Restaurant::where(
            'slug',
            $slug
        )->firstOrFail();
        // Stable order (oldest first): without it Postgres may return updated rows in a new order.
        $branches = Branch::where(
            'restaurant_id',
            $restaurant->id
        )->orderBy('created_at')->orderBy('id')->get();

        // Each branch says which order types it takes right now (delivery off → no delivery).
        $branches->each(fn (Branch $branch) => $branch->setRelation('restaurant', $restaurant));
        $branches->each->makeHidden('restaurant');
        $branches->append('allowed_order_types');

        return response()->json(
            $branches
        );
    }

    public function authorizedBranch(Request $request)
    {
        $user = $request->user();
        $branches = Branch::where('restaurant_id', $user->restaurant_id)
            ->orderBy('created_at')
            ->orderBy('id')
            ->get();

        return response()->json($branches);
    }

    public function store(StoreBranchRequest $request, PlanLimitService $planLimits): JsonResponse
    {
        $this->authorize('create', Branch::class);

        $branch = $planLimits->createWithinLimit(
            $request->user()->restaurant_id,
            PlanResource::Branches,
            fn () => Branch::create([
                ...$request->validated(),
                'restaurant_id' => $request->user()->restaurant_id,
            ])
        );

        return response()->json([
            'message' => 'Branch created successfully.',
            'data' => $branch,
        ], 201);
    }

    public function show(Branch $branch): JsonResponse
    {
        $this->authorize('view', $branch);

        return response()->json([
            'data' => $branch,
        ]);
    }

    public function update(
        UpdateBranchRequest $request,
        Branch $branch
    ): JsonResponse {
        $this->authorize('update', $branch);

        $branch->update(
            $request->validated()
        );

        return response()->json([
            'message' => 'Branch updated successfully.',
            'data' => $branch->fresh(),
        ]);
    }

    /**
     * Switches delivery on or off for one branch. Changes only `delivery_available`.
     */
    public function updateDelivery(UpdateBranchDeliveryRequest $request, Branch $branch): JsonResponse
    {
        $this->authorize('updateDelivery', $branch);

        $branch->update(['delivery_available' => $request->boolean('delivery_available')]);

        return response()->json([
            'data' => [
                'id' => $branch->id,
                'delivery_available' => $branch->delivery_available,
            ],
        ]);
    }

    /**
     * Switches delivery on or off for every branch of the admin's restaurant in one go.
     */
    public function updateDeliveryForAll(UpdateBranchDeliveryRequest $request): JsonResponse
    {
        $this->authorize('updateDeliveryForAll', Branch::class);

        $restaurantId = $request->user()->restaurant_id;
        $deliveryAvailable = $request->boolean('delivery_available');

        Branch::where('restaurant_id', $restaurantId)->update(['delivery_available' => $deliveryAvailable]);

        return response()->json([
            'data' => Branch::where('restaurant_id', $restaurantId)
                ->orderBy('created_at')
                ->orderBy('id')
                ->get(['id', 'delivery_available']),
        ]);
    }

    public function destroy(Branch $branch): JsonResponse
    {
        $this->authorize('delete', $branch);

        $branch->delete();

        return response()->json([
            'message' => 'Branch deleted successfully.',
        ]);
    }
}

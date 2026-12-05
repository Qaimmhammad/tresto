<?php

namespace App\Http\Controllers\PlatformAdmin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryArea;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Platform-only management of the delivery areas: districts and their neighborhoods. Restaurants
 * never reach these routes; they only choose areas and prices for their branches.
 */
class PlatformDeliveryAreaController extends Controller
{
    /**
     * All districts with their neighborhoods, in display order.
     */
    public function index(): JsonResponse
    {
        $districts = DeliveryArea::districts()->with('children')->get();

        return response()->json([
            'data' => $districts->map(fn (DeliveryArea $district) => [
                ...$this->describe($district),
                'neighborhoods' => $district->children->map($this->describe(...))->values()->all(),
            ])->values()->all(),
        ]);
    }

    /**
     * Adds a district (no parent_id) or a neighborhood (parent_id = a district), at the end.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'parent_id' => [
                'nullable',
                'ulid',
                // Two levels only: a neighborhood's parent must be a district.
                Rule::exists('delivery_areas', 'id')->whereNull('parent_id'),
            ],
            'name' => ['required', 'string', 'max:100'],
        ]);

        $parentId = $validated['parent_id'] ?? null;
        $name = trim($validated['name']);
        $this->ensureUniqueName($parentId, $name);

        $area = DeliveryArea::create([
            'parent_id' => $parentId,
            'name' => $name,
            'sort_order' => (int) DeliveryArea::where('parent_id', $parentId)->max('sort_order') + 1,
        ]);

        return response()->json([
            'message' => 'Delivery area created.',
            'data' => $this->describe($area),
        ], 201);
    }

    /**
     * Renames an area.
     */
    public function update(Request $request, DeliveryArea $deliveryArea): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $name = trim($validated['name']);
        $this->ensureUniqueName($deliveryArea->parent_id, $name, $deliveryArea->id);
        $deliveryArea->update(['name' => $name]);

        return response()->json([
            'message' => 'Delivery area updated.',
            'data' => $this->describe($deliveryArea),
        ]);
    }

    /**
     * Moves an area one place up or down among its siblings.
     */
    public function move(Request $request, DeliveryArea $deliveryArea): JsonResponse
    {
        $validated = $request->validate([
            'direction' => ['required', Rule::in(['up', 'down'])],
        ]);

        DB::transaction(function () use ($deliveryArea, $validated) {
            // Renumber the siblings first so equal or missing sort orders can't block a move.
            $siblings = DeliveryArea::where('parent_id', $deliveryArea->parent_id)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->lockForUpdate()
                ->get()
                ->values();

            $index = $siblings->search(fn (DeliveryArea $area) => $area->id === $deliveryArea->id);
            $target = $validated['direction'] === 'up' ? $index - 1 : $index + 1;

            if ($index === false || ! $siblings->has($target)) {
                return;
            }

            $ordered = $siblings->all();
            [$ordered[$index], $ordered[$target]] = [$ordered[$target], $ordered[$index]];

            foreach ($ordered as $position => $area) {
                if ($area->sort_order !== $position + 1) {
                    $area->update(['sort_order' => $position + 1]);
                }
            }
        });

        return response()->json([
            'message' => 'Delivery area moved.',
        ]);
    }

    /**
     * Deletes an area. A district takes its neighborhoods with it; branch settings for them go too.
     * Past orders keep the area name and fee they were charged.
     */
    public function destroy(DeliveryArea $deliveryArea): JsonResponse
    {
        $deliveryArea->delete();

        return response()->json([
            'message' => 'Delivery area deleted.',
        ]);
    }

    private function ensureUniqueName(?string $parentId, string $name, ?string $ignoreId = null): void
    {
        $exists = DeliveryArea::where('parent_id', $parentId)
            ->where('name', $name)
            ->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists();

        if ($exists) {
            abort(response()->json([
                'message' => 'An area with this name already exists here.',
                'errors' => ['name' => ['An area with this name already exists here.']],
            ], 422));
        }
    }

    /**
     * @return array{id: string, parent_id: ?string, name: string, sort_order: int}
     */
    private function describe(DeliveryArea $area): array
    {
        return [
            'id' => $area->id,
            'parent_id' => $area->parent_id,
            'name' => $area->name,
            'sort_order' => (int) $area->sort_order,
        ];
    }
}

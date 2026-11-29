<?php

namespace App\Http\Controllers\PlatformAdmin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryArea;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Platform-only review of the shared geographical catalog: list entries (e.g. the pending OSM
 * candidates) and approve, reject or correct them. Restaurants never reach these routes.
 */
class PlatformDeliveryAreaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', Rule::in(DeliveryArea::STATUSES)],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $areas = DeliveryArea::query()
            ->with('parent:id,name_ar,name_en,type')
            ->when($validated['status'] ?? null, fn ($query, string $status) => $query->where('verification_status', $status))
            // lower() on both sides: LIKE is case-sensitive on PostgreSQL.
            ->when($validated['search'] ?? null, fn ($query, string $search) => $query->where(
                fn ($query) => $query->where('name_ar', 'like', "%{$search}%")
                    ->orWhereRaw('lower(name_en) like ?', ['%'.mb_strtolower($search).'%'])
            ))
            ->orderBy('type')
            ->orderBy('name_ar')
            ->paginate(100);

        return response()->json($areas);
    }

    public function update(Request $request, DeliveryArea $deliveryArea): JsonResponse
    {
        $validated = $request->validate([
            'verification_status' => ['sometimes', Rule::in(DeliveryArea::STATUSES)],
            'is_active' => ['sometimes', 'boolean'],
            'name_ar' => ['sometimes', 'string', 'max:255'],
            'name_en' => ['sometimes', 'nullable', 'string', 'max:255'],
            'type' => ['sometimes', Rule::in(DeliveryArea::TYPES)],
            'parent_id' => [
                'sometimes',
                'nullable',
                'ulid',
                Rule::exists('delivery_areas', 'id'),
                Rule::notIn([$deliveryArea->id]),
            ],
            'review_notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        if (array_key_exists('parent_id', $validated) && $validated['parent_id'] && $this->isDescendant($validated['parent_id'], $deliveryArea)) {
            return response()->json([
                'message' => 'An area cannot be moved under one of its own descendants.',
            ], 422);
        }

        $deliveryArea->update($validated);

        return response()->json([
            'message' => 'Delivery area updated.',
            'data' => $deliveryArea->fresh('parent'),
        ]);
    }

    private function isDescendant(string $candidateId, DeliveryArea $area): bool
    {
        $current = DeliveryArea::find($candidateId);

        for ($depth = 0; $current && $depth < 20; $depth++) {
            if ($current->id === $area->id) {
                return true;
            }

            $current = $current->parent;
        }

        return false;
    }
}

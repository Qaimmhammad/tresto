<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Exception;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class CategoryController extends Controller implements HasMiddleware
{
    use AuthorizesRequests;
    public static function middleware(): array
    {
        return [
            new Middleware('auth:sanctum', only: [
                'store',
                'update',
                'reorder',
                'destroy',
            ]),
        ];
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $this->authorize('viewAny', Category::class);

        try {
            $categories = Category::where(
                'restaurant_id',
                $request->user()->restaurant_id
            )->ordered()->get();

            return response()->json($categories, 200);

        } catch (Exception $e) {
            return response()->json([
                'message' => 'Failed to get categories.',
            ], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $this->authorize('create', Category::class);

        try {
            $validated = $request->validate([
                'name' => ['required', 'string', 'min:3', 'max:20'],
                'sort_order' => ['sometimes', 'integer', 'min:0'],
            ]);

            // Without a sort_order the category goes last (see Category::booted).
            $category = Category::create([
                'name' => $validated['name'],
                'restaurant_id' => $request->user()->restaurant_id,
                'sort_order' => $validated['sort_order'] ?? null,
            ]);

            return response()->json($category, 201);

        } catch (Exception $e) {
            return response()->json([
                'message' => 'Failed to create category.',
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $id)
    {
        try {
            $category = Category::where('restaurant_id', $request->user()->restaurant_id)
                ->findOrFail($id);
            $this->authorize('view', $category);

            return response()->json($category, 200);

        } catch (Exception $e) {
            return response()->json([
                'message' => 'Category not found.',
            ], 404);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        try {
            $validated = $request->validate([
                'name' => ['sometimes', 'required', 'string', 'min:3', 'max:20'],
                'sort_order' => ['sometimes', 'integer', 'min:0'],
            ]);

            $category = Category::where(
                'restaurant_id',
                $request->user()->restaurant_id
            )->findOrFail($id);
            $this->authorize('update', $category);

            $category->update($validated);

            return response()->json($category, 200);

        } catch (Exception $e) {
            return response()->json([
                'message' => 'Failed to update category.',
            ], 500);
        }
    }

    /**
     * Set the order of the restaurant's categories in one go.
     * Body: { "ids": ["<first category id>", "<second>", ...] } — every category of the restaurant, once.
     */
    public function reorder(Request $request)
    {
        $this->authorize('reorder', Category::class);

        $restaurantId = $request->user()->restaurant_id;

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => [
                'required',
                'string',
                'distinct',
                Rule::exists('categories', 'id')->where('restaurant_id', $restaurantId),
            ],
        ]);

        $total = Category::where('restaurant_id', $restaurantId)->count();
        if (count($validated['ids']) !== $total) {
            return response()->json([
                'message' => 'The order must list every category of the restaurant exactly once.',
            ], 422);
        }

        DB::transaction(function () use ($validated, $restaurantId) {
            foreach ($validated['ids'] as $position => $id) {
                Category::where('restaurant_id', $restaurantId)
                    ->whereKey($id)
                    ->update(['sort_order' => $position]);
            }
        });

        return response()->json(
            Category::where('restaurant_id', $restaurantId)->ordered()->get(),
            200
        );
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        try {
            $category = Category::where(
                'restaurant_id',
                $request->user()->restaurant_id
            )->findOrFail($id);
            $this->authorize('delete', $category);

            $category->delete();

            return response()->json([
                'message' => 'Category deleted successfully.',
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'message' => 'Failed to delete category.',
            ], 500);
        }
    }
}
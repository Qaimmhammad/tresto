<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Index categories by their position within a restaurant, and give the
     * existing ones (all still at 0) a position in the order they were created.
     */
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->index(['restaurant_id', 'sort_order']);
        });

        DB::table('categories')
            ->select('restaurant_id')
            ->distinct()
            ->pluck('restaurant_id')
            ->each(function (string $restaurantId) {
                DB::table('categories')
                    ->where('restaurant_id', $restaurantId)
                    ->orderBy('created_at')
                    ->orderBy('id')
                    ->pluck('id')
                    ->each(fn (string $id, int $position) => DB::table('categories')
                        ->where('id', $id)
                        ->update(['sort_order' => $position]));
            });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropIndex(['restaurant_id', 'sort_order']);
        });
    }
};

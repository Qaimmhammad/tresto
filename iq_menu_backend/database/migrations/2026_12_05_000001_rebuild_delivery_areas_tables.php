<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Replaces the old any-depth catalog (verification statuses, slugs, OSM research) with a
     * two-level list: district (parent_id null) → neighborhood. Branch settings are rebuilt too.
     * Orders keep their snapshot (delivery_area_name, delivery_fee); only their link is cleared.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropForeign(['delivery_area_id']);
        });

        Schema::dropIfExists('branch_delivery_areas');
        Schema::dropIfExists('delivery_areas');

        Schema::create('delivery_areas', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->ulid('parent_id')->nullable();
            $table->string('name');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            // The same neighborhood name exists in several districts, so names are unique per parent.
            $table->unique(['parent_id', 'name']);
            $table->index(['parent_id', 'sort_order']);
        });

        // Added after the primary key exists: PostgreSQL rejects a self-referencing foreign key
        // created in the same statement batch.
        Schema::table('delivery_areas', function (Blueprint $table) {
            $table->foreign('parent_id')->references('id')->on('delivery_areas')->cascadeOnDelete();
        });

        Schema::create('branch_delivery_areas', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('delivery_area_id')->constrained()->cascadeOnDelete();
            $table->boolean('is_enabled')->default(true);
            $table->unsignedInteger('delivery_fee')->nullable();
            $table->timestamps();

            $table->unique(['branch_id', 'delivery_area_id']);
        });

        DB::table('orders')->whereNotNull('delivery_area_id')->update(['delivery_area_id' => null]);

        Schema::table('orders', function (Blueprint $table) {
            $table->foreign('delivery_area_id')->references('id')->on('delivery_areas')->nullOnDelete();
        });
    }

    /**
     * Not reversible: the old catalog and its research data are gone.
     */
    public function down(): void
    {
        throw new RuntimeException('The delivery areas rebuild cannot be rolled back.');
    }
};

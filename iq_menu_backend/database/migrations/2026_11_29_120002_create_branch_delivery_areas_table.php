<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A branch's explicit delivery setting for one catalog area. Areas without a row inherit the
     * nearest configured ancestor; an explicit disabled row blocks the area and its descendants.
     */
    public function up(): void
    {
        Schema::create('branch_delivery_areas', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('delivery_area_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('delivery_fee')->default(0);
            $table->boolean('is_enabled')->default(true);
            $table->timestamps();

            $table->unique(['branch_id', 'delivery_area_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branch_delivery_areas');
    }
};

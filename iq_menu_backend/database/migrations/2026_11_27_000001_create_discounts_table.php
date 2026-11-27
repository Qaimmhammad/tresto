<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('discounts', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('restaurant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('type');
            $table->unsignedBigInteger('value');
            $table->unsignedBigInteger('max_discount_amount')->nullable();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['restaurant_id', 'is_active']);
        });

        Schema::create('discount_meal', function (Blueprint $table) {
            $table->foreignUlid('discount_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('meal_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['discount_id', 'meal_id']);
            $table->index('meal_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('discount_meal');
        Schema::dropIfExists('discounts');
    }
};

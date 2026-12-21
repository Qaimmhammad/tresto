<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Discounts are rounded to 250 IQD, the smallest coin. Each restaurant owner picks the
 * direction: "up" (the customer gets the extra) or "down" (the restaurant keeps it).
 * Existing restaurants get "up", which is how discounts were already rounded.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            $table->string('discount_rounding', 8)->default('up');
        });
    }

    public function down(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            $table->dropColumn('discount_rounding');
        });
    }
};

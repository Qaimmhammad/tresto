<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Discounts and promo codes can be limited to some order types. Existing rows get every
 * type through the column default, so they keep behaving exactly as before.
 */
return new class extends Migration
{
    private const ALL_ORDER_TYPES = '["pickup","delivery","dine_in"]';

    public function up(): void
    {
        foreach (['discounts', 'promo_codes'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->json('order_types')->default(self::ALL_ORDER_TYPES);
            });
        }
    }

    public function down(): void
    {
        foreach (['discounts', 'promo_codes'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropColumn('order_types');
            });
        }
    }
};

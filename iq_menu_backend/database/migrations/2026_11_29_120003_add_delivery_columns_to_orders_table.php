<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Snapshot of the delivery fee and area actually charged, so old orders keep their price and
     * area name when a branch changes its prices or the catalog is corrected later.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignUlid('delivery_area_id')->nullable()->after('address')->constrained()->nullOnDelete();
            $table->string('delivery_area_name')->nullable()->after('delivery_area_id');
            $table->unsignedInteger('delivery_fee')->default(0)->after('promo_discount_amount');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('delivery_area_id');
            $table->dropColumn(['delivery_area_name', 'delivery_fee']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->unsignedBigInteger('subtotal')->default(0)->after('status');
            $table->unsignedBigInteger('meal_discount_total')->default(0)->after('subtotal');
            $table->foreignUlid('promo_code_id')->nullable()->after('meal_discount_total')->constrained()->nullOnDelete();
            $table->string('promo_code', 50)->nullable()->after('promo_code_id');
            $table->unsignedBigInteger('promo_discount_amount')->default(0)->after('promo_code');
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->unsignedBigInteger('original_unit_price')->default(0)->after('quantity');
            $table->foreignUlid('discount_id')->nullable()->after('original_unit_price')->constrained()->nullOnDelete();
            $table->unsignedBigInteger('discount_amount')->default(0)->after('discount_id');
        });

        DB::table('orders')->update(['subtotal' => DB::raw('total_price')]);
        DB::table('order_items')->update(['original_unit_price' => DB::raw('unit_price')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('discount_id');
            $table->dropColumn(['original_unit_price', 'discount_amount']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('promo_code_id');
            $table->dropColumn(['subtotal', 'meal_discount_total', 'promo_code', 'promo_discount_amount']);
        });
    }
};

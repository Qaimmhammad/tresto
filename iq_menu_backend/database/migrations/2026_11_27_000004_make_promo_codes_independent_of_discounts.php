<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Promo codes carry their own discount configuration instead of referencing a Discount.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('promo_codes', function (Blueprint $table) {
            $table->string('type')->default('percentage')->after('code');
            $table->unsignedBigInteger('value')->default(0)->after('type');
            $table->unsignedBigInteger('max_discount_amount')->nullable()->after('value');
        });

        DB::table('promo_codes')
            ->join('discounts', 'discounts.id', '=', 'promo_codes.discount_id')
            ->select('promo_codes.id', 'discounts.type', 'discounts.value', 'discounts.max_discount_amount')
            ->orderBy('promo_codes.id')
            ->each(function (object $row): void {
                DB::table('promo_codes')->where('id', $row->id)->update([
                    'type' => $row->type,
                    'value' => $row->value,
                    'max_discount_amount' => $row->max_discount_amount,
                ]);
            });

        Schema::table('promo_codes', function (Blueprint $table) {
            $table->dropConstrainedForeignId('discount_id');
        });
    }

    /**
     * Reverse the migrations. Promo codes cannot be re-linked to their original discounts.
     */
    public function down(): void
    {
        Schema::table('promo_codes', function (Blueprint $table) {
            $table->foreignUlid('discount_id')->nullable()->after('restaurant_id')->constrained()->nullOnDelete();
            $table->dropColumn(['type', 'value', 'max_discount_amount']);
        });
    }
};

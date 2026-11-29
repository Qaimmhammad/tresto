<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Adds a secret, unguessable token so customers can follow their order without logging in.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('tracking_token', 64)->nullable()->unique()->after('order_number');
        });

        // eachById pages by id, so rows updated in one chunk can't shift the next chunk (offset paging would skip rows).
        DB::table('orders')->whereNull('tracking_token')->eachById(function (object $order): void {
            DB::table('orders')->where('id', $order->id)->update(['tracking_token' => Str::random(40)]);
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['tracking_token']);
            $table->dropColumn('tracking_token');
        });
    }
};

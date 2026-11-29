<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * History of every status an order went through, so the tracking page can show when each step happened.
     */
    public function up(): void
    {
        Schema::create('order_status_changes', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('order_id')->constrained()->cascadeOnDelete();
            $table->string('status');
            $table->timestamp('created_at')->useCurrent();

            $table->index(['order_id', 'created_at']);
        });

        DB::table('orders')->orderBy('id')->each(function (object $order): void {
            DB::table('order_status_changes')->insert([
                'id' => (string) Str::ulid(),
                'order_id' => $order->id,
                'status' => $order->status,
                'created_at' => $order->updated_at ?? $order->created_at ?? now(),
            ]);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_status_changes');
    }
};

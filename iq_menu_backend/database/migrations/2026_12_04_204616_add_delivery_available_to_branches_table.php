<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The restaurant admin's per-branch delivery switch. Defaults to on, so existing branches keep
     * delivering exactly as before (coverage still comes from branch_delivery_areas).
     */
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->boolean('delivery_available')->default(true)->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn('delivery_available');
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Owners can now be reached (phone) and can reset a forgotten password by email (optional).
     * Restaurants get a subscription end date, set by platform admins.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('email')->nullable()->unique()->after('user_name');
            $table->string('phone', 20)->nullable()->after('email');
        });

        Schema::table('restaurants', function (Blueprint $table) {
            // Null means the plan does not expire (e.g. the free plan or a manual arrangement).
            $table->timestamp('subscription_expires_at')->nullable()->after('subscription_type');
        });
    }

    public function down(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            $table->dropColumn('subscription_expires_at');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['email']);
            $table->dropColumn(['email', 'phone']);
        });
    }
};

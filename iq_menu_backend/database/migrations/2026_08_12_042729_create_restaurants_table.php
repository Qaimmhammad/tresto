<?php

use App\Enums\BusinessType;
use App\Enums\RestaurantStatus;
use App\Enums\SubscriptionType;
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
        Schema::create('restaurants', function (Blueprint $table) {
            $table->ulid(column: 'id')->primary();
            $table->string(column: 'name', length: 50)->nullable(value: false);
            $table->string(column: 'slug', length: 50)->nullable(value: false)->unique();
            // Platform-level status, managed only by platform admins.
            $table->string(column: 'status', length: 20)->default(RestaurantStatus::Active->value);
            // Subscription plan, managed only by platform admins.
            $table->string(column: 'subscription_type', length: 20)->default(SubscriptionType::Free->value);
            $table->string(column: 'business_type', length: 30)->default(BusinessType::Restaurant->value);
            // Manual temporary closure, controlled by the restaurant admin.
            $table->boolean(column: 'is_manually_closed')->default(false);
            $table->timestamp(column: 'manually_closed_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('restaurants');
    }
};

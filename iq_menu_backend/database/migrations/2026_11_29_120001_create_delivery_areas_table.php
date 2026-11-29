<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The shared geographical catalog (governorate → district → subdistrict → neighborhood ...).
     * Managed by the platform only; restaurants just choose which areas their branches serve.
     * Depth is not fixed: every level is a row pointing at its parent.
     */
    public function up(): void
    {
        Schema::create('delivery_areas', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->ulid('parent_id')->nullable();
            $table->string('name_ar');
            $table->string('name_en')->nullable();
            $table->string('slug')->unique();
            $table->string('type', 30);
            $table->string('source')->nullable();
            $table->string('source_reference')->nullable();
            $table->text('review_notes')->nullable();
            $table->string('verification_status', 20)->default('pending');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['parent_id', 'verification_status', 'is_active']);
        });

        // Added after the table (and its primary key) exist: PostgreSQL rejects a self-referencing
        // foreign key created in the same statement batch, before the primary key constraint.
        Schema::table('delivery_areas', function (Blueprint $table) {
            $table->foreign('parent_id')->references('id')->on('delivery_areas')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_areas');
    }
};

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A delivery area managed by the platform. Two levels: a district (no parent) and its
 * neighborhoods. Restaurants only choose which areas their branches serve and the price.
 */
class DeliveryArea extends Model
{
    use HasUlids;

    protected $fillable = [
        'parent_id',
        'name',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort_order')->orderBy('name');
    }

    /**
     * @param  Builder<DeliveryArea>  $query
     */
    public function scopeDistricts(Builder $query): void
    {
        $query->whereNull('parent_id')->orderBy('sort_order')->orderBy('name');
    }

    public function isDistrict(): bool
    {
        return $this->parent_id === null;
    }

    /**
     * "District - Neighborhood": neighborhood names repeat across districts, so orders store both.
     */
    public function fullName(): string
    {
        return $this->parent ? "{$this->parent->name} - {$this->name}" : $this->name;
    }
}

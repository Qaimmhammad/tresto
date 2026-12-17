<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasUlids;

    protected $fillable = [
        "name",
        "restaurant_id",
        "sort_order"
    ];

    protected $casts = [
        'sort_order' => 'integer',
    ];

    /**
     * A new category without an explicit position goes after the restaurant's last one.
     */
    protected static function booted(): void
    {
        static::creating(function (Category $category) {
            if ($category->sort_order === null && $category->restaurant_id) {
                $last = static::where('restaurant_id', $category->restaurant_id)->max('sort_order');
                $category->sort_order = $last === null ? 0 : $last + 1;
            }
        });
    }

    /**
     * Categories in the order the restaurant arranged them.
     */
    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('created_at')->orderBy('id');
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function meals(): HasMany
    {
        return $this->hasMany(Meal::class);
    }
}

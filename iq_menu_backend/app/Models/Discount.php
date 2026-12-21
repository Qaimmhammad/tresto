<?php

namespace App\Models;

use App\Models\Concerns\HasOrderTypes;
use App\Services\DiscountCalculator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

class Discount extends Model
{
    use HasOrderTypes, HasUlids;

    public const TYPE_PERCENTAGE = DiscountCalculator::TYPE_PERCENTAGE;

    public const TYPE_FIXED = DiscountCalculator::TYPE_FIXED;

    protected $attributes = [
        'is_active' => true,
        'order_types' => self::ALL_ORDER_TYPES_JSON,
    ];

    protected $fillable = [
        'restaurant_id',
        'name',
        'type',
        'value',
        'max_discount_amount',
        'starts_at',
        'ends_at',
        'is_active',
        'order_types',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'integer',
            'max_discount_amount' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
            'order_types' => 'array',
        ];
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function meals(): BelongsToMany
    {
        return $this->belongsToMany(Meal::class)->withTimestamps();
    }

    /**
     * Discounts that are active and inside their date window at the given moment.
     */
    public function scopeCurrentlyActive(Builder $query, ?Carbon $at = null): void
    {
        $at ??= now();

        $query->where('discounts.is_active', true)
            ->where(fn (Builder $q) => $q->whereNull('discounts.starts_at')->orWhere('discounts.starts_at', '<=', $at))
            ->where(fn (Builder $q) => $q->whereNull('discounts.ends_at')->orWhere('discounts.ends_at', '>=', $at));
    }

    /**
     * Active discounts whose date window overlaps the given window (null bounds are open-ended).
     */
    public function scopeOverlapping(Builder $query, ?Carbon $startsAt, ?Carbon $endsAt): void
    {
        $query->where('discounts.is_active', true);

        if ($endsAt) {
            $query->where(fn (Builder $q) => $q->whereNull('discounts.starts_at')->orWhere('discounts.starts_at', '<=', $endsAt));
        }

        if ($startsAt) {
            $query->where(fn (Builder $q) => $q->whereNull('discounts.ends_at')->orWhere('discounts.ends_at', '>=', $startsAt));
        }
    }

    public function isCurrentlyActive(?Carbon $at = null): bool
    {
        $at ??= now();

        return $this->is_active
            && ($this->starts_at === null || $this->starts_at->lte($at))
            && ($this->ends_at === null || $this->ends_at->gte($at));
    }

    /**
     * The discount this meal discount gives on the given amount.
     */
    public function calculateDiscountAmount(int $amount, string $rounding = DiscountCalculator::ROUND_UP): int
    {
        return DiscountCalculator::calculate($this->type, $this->value, $this->max_discount_amount, $amount, $rounding);
    }
}

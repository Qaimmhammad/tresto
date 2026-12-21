<?php

namespace App\Models;

use App\Models\Concerns\HasOrderTypes;
use App\Services\DiscountCalculator;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class PromoCode extends Model
{
    use HasOrderTypes, HasUlids;

    /**
     * Orders in these statuses do not consume promo code usage.
     */
    public const NON_CONSUMING_ORDER_STATUSES = ['rejected', 'cancelled'];

    protected $attributes = [
        'is_active' => true,
        'order_types' => self::ALL_ORDER_TYPES_JSON,
    ];

    protected $fillable = [
        'restaurant_id',
        'code',
        'type',
        'value',
        'max_discount_amount',
        'min_order_amount',
        'usage_limit',
        'usage_limit_per_customer',
        'expires_at',
        'is_active',
        'order_types',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'integer',
            'max_discount_amount' => 'integer',
            'min_order_amount' => 'integer',
            'usage_limit' => 'integer',
            'usage_limit_per_customer' => 'integer',
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
            'order_types' => 'array',
        ];
    }

    protected function code(): Attribute
    {
        return Attribute::make(
            set: fn (string $value) => self::normalizeCode($value),
        );
    }

    public static function normalizeCode(string $code): string
    {
        return strtoupper(trim($code));
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function isExpired(?Carbon $at = null): bool
    {
        return $this->expires_at !== null && $this->expires_at->lt($at ?? now());
    }

    /**
     * The discount this promo code gives on the given (already meal-discounted) subtotal.
     */
    public function calculateDiscountAmount(int $amount, string $rounding = DiscountCalculator::ROUND_UP): int
    {
        return DiscountCalculator::calculate($this->type, $this->value, $this->max_discount_amount, $amount, $rounding);
    }
}

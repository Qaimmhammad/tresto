<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Meal extends Model
{
    use HasUlids;

    protected $fillable = [
        'restaurant_id',
        'category_id',
        'name',
        'description',
        'price',
        'image_url',
        'is_available',
        'options',
    ];

    protected function casts(): array
    {
        return [
            'options' => 'array',
            'is_available' => 'boolean',
            'price' => 'integer',
        ];
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function discounts(): BelongsToMany
    {
        return $this->belongsToMany(Discount::class)->withTimestamps();
    }

    /**
     * Load the current discount and expose `discounted_price` / `active_discount` for menu display.
     */
    public function withDiscountedPrice(): static
    {
        $discount = $this->currentDiscount();

        $this->setAttribute('discounted_price', $this->price - ($discount?->calculateDiscountAmount($this->price) ?? 0));
        $this->setAttribute('active_discount', $discount?->only(['id', 'type', 'value', 'max_discount_amount', 'ends_at']));
        $this->unsetRelation('discounts');

        return $this;
    }

    /**
     * The discount currently applied to this meal for the given order type (overlapping active
     * discounts for the same order type are prevented). Without an order type only a discount
     * that covers every order type applies.
     */
    public function currentDiscount(?string $orderType = null): ?Discount
    {
        $discounts = $this->relationLoaded('discounts')
            ? $this->discounts
            : $this->discounts()->currentlyActive()->get();

        return $discounts
            ->filter(fn (Discount $discount) => $discount->isCurrentlyActive() && $discount->appliesToOrderType($orderType))
            ->sortByDesc('created_at')
            ->first();
    }
}

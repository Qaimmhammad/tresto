<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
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
        // The menu price only drops for a discount that covers every order type: the customer
        // picks the order type at checkout. A discount limited to some order types is still
        // exposed (with its order_types) so the menu can show a badge naming them.
        $allTypesDiscount = $this->currentDiscount();
        $shownDiscount = $allTypesDiscount ?? $this->latestOrderTypeLimitedDiscount();

        $this->setAttribute('discounted_price', $this->price - ($allTypesDiscount?->calculateDiscountAmount($this->price) ?? 0));
        $this->setAttribute('active_discount', $shownDiscount?->only(['id', 'type', 'value', 'max_discount_amount', 'ends_at', 'order_types']));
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
        return $this->activeDiscounts()
            ->filter(fn (Discount $discount) => $discount->appliesToOrderType($orderType))
            ->sortByDesc('created_at')
            ->first();
    }

    /**
     * The most recent currently active discount that is limited to some order types.
     */
    private function latestOrderTypeLimitedDiscount(): ?Discount
    {
        return $this->activeDiscounts()
            ->reject(fn (Discount $discount) => $discount->coversAllOrderTypes())
            ->sortByDesc('created_at')
            ->first();
    }

    /**
     * @return Collection<int, Discount>
     */
    private function activeDiscounts(): Collection
    {
        $discounts = $this->relationLoaded('discounts')
            ? $this->discounts
            : $this->discounts()->currentlyActive()->get();

        return $discounts
            ->filter(fn (Discount $discount) => $discount->isCurrentlyActive());
    }
}

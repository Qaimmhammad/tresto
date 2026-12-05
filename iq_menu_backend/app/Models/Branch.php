<?php

namespace App\Models;

use App\Enums\OrderType;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Branch extends Model
{
    use HasUlids;

    protected $fillable = [
        'name',
        'longitude',
        'latitude',
        'address',
        'status',
        'restaurant_id',
        'delivery_available',
    ];

    /** Same default as the column, so a branch created in this request already reads "on". */
    protected $attributes = [
        'delivery_available' => true,
    ];

    protected function casts(): array
    {
        return [
            'delivery_available' => 'boolean',
        ];
    }

    /**
     * Order types this branch takes right now: the restaurant's (business type + plan), without
     * delivery while the admin has switched delivery off for this branch.
     *
     * @return list<string>
     */
    public function acceptedOrderTypes(): array
    {
        $types = $this->restaurant->acceptedOrderTypes();

        if ($this->delivery_available) {
            return $types;
        }

        return array_values(array_filter($types, fn (string $type) => $type !== OrderType::Delivery->value));
    }

    public function allowsOrderType(string $orderType): bool
    {
        return in_array($orderType, $this->acceptedOrderTypes(), true);
    }

    /**
     * Exposed as `allowed_order_types` only where it is appended (the public branch list), so
     * other branch payloads don't load the restaurant.
     */
    protected function allowedOrderTypes(): Attribute
    {
        return Attribute::get(fn () => $this->acceptedOrderTypes());
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function tables(): HasMany
    {
        return $this->hasMany(Table::class);
    }

    public function deliveryAreaSettings(): HasMany
    {
        return $this->hasMany(BranchDeliveryArea::class);
    }
}

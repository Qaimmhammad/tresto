<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class Order extends Model
{
    use HasUlids;

    protected $fillable = [
        'restaurant_id',
        'branch_id',
        'table_id',
        'customer_name',
        'customer_phone_number',
        'description',
        'order_type',
        'status',
        'total_price',
        'address',
        'subtotal',
        'meal_discount_total',
        'promo_code_id',
        'promo_code',
        'promo_discount_amount',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'integer',
            'meal_discount_total' => 'integer',
            'promo_discount_amount' => 'integer',
            'total_price' => 'integer',
        ];
    }

    public function promoCode(): BelongsTo
    {
        return $this->belongsTo(PromoCode::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function table(): BelongsTo
    {
        return $this->belongsTo(Table::class);
    }

    protected static function booted(): void
    {
        static::creating(function (Order $order) {
            if (! $order->order_number) {
                $lastOrder = DB::table('orders')
                    ->where('restaurant_id', $order->restaurant_id)
                    ->orderByDesc('order_number')
                    ->lockForUpdate()
                    ->first();

                $order->order_number = ($lastOrder?->order_number ?? 0) + 1;
            }
        });
    }
}

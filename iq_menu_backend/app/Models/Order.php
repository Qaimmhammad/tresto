<?php

namespace App\Models;

use App\Events\OrderStatusUpdated;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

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
        'arrival_minutes',
        'order_type',
        'status',
        'total_price',
        'address',
        'subtotal',
        'meal_discount_total',
        'promo_code_id',
        'promo_code',
        'promo_discount_amount',
        'delivery_area_id',
        'delivery_area_name',
        'delivery_fee',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'integer',
            'meal_discount_total' => 'integer',
            'promo_discount_amount' => 'integer',
            'delivery_fee' => 'integer',
            'total_price' => 'integer',
            'arrival_minutes' => 'integer',
        ];
    }

    public function promoCode(): BelongsTo
    {
        return $this->belongsTo(PromoCode::class);
    }

    /**
     * The customer-safe view of the order for the public tracking page and its live updates.
     * Deliberately excludes the phone number, address and internal ids.
     *
     * @return array<string, mixed>
     */
    public function toTrackingArray(): array
    {
        $this->loadMissing(['items', 'table', 'branch', 'restaurant.settings', 'statusChanges']);

        return [
            'tracking_token' => $this->tracking_token,
            'order_number' => $this->order_number,
            'order_type' => $this->order_type,
            'status' => $this->status,
            'customer_name' => $this->customer_name,
            'description' => $this->description,
            'arrival_minutes' => $this->arrival_minutes,
            'subtotal' => $this->subtotal,
            'meal_discount_total' => $this->meal_discount_total,
            'promo_code' => $this->promo_code,
            'promo_discount_amount' => $this->promo_discount_amount,
            'delivery_fee' => $this->delivery_fee,
            'delivery_area_name' => $this->delivery_area_name,
            'total_price' => $this->total_price,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'restaurant' => [
                'name' => $this->restaurant?->name,
                'slug' => $this->restaurant?->slug,
                'logo_url' => $this->restaurant?->settings?->logo_url,
                'primary_color' => $this->restaurant?->settings?->primary_color,
            ],
            'branch' => [
                'name' => $this->branch?->name,
                'address' => $this->branch?->address,
            ],
            'table_number' => $this->table_id ? (string) $this->getRelationValue('table')?->table_number : null,
            'items' => $this->items->map(fn (OrderItem $item): array => [
                'meal_name' => $item->meal_name,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'selected_options' => $item->selected_options,
                'total_price' => $item->total_price,
            ])->values()->all(),
            'status_changes' => $this->statusChanges->map(fn (OrderStatusChange $change): array => [
                'status' => $change->status,
                'at' => $change->created_at?->toISOString(),
            ])->values()->all(),
        ];
    }

    public function statusChanges(): HasMany
    {
        return $this->hasMany(OrderStatusChange::class)->oldest('created_at')->oldest('id');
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

    public function deliveryArea(): BelongsTo
    {
        return $this->belongsTo(DeliveryArea::class);
    }

    public function table(): BelongsTo
    {
        return $this->belongsTo(Table::class);
    }

    protected static function booted(): void
    {
        static::creating(function (Order $order) {
            $order->tracking_token ??= Str::random(40);

            if (! $order->order_number) {
                $lastOrder = DB::table('orders')
                    ->where('restaurant_id', $order->restaurant_id)
                    ->orderByDesc('order_number')
                    ->lockForUpdate()
                    ->first();

                $order->order_number = ($lastOrder?->order_number ?? 0) + 1;
            }
        });

        static::created(function (Order $order): void {
            $order->statusChanges()->create(['status' => $order->status]);
        });

        static::updated(function (Order $order): void {
            if (! $order->wasChanged('status')) {
                return;
            }

            $order->statusChanges()->create(['status' => $order->status]);
            $order->unsetRelation('statusChanges');

            // A broadcasting outage (e.g. Reverb down) must never block staff from updating orders.
            try {
                OrderStatusUpdated::dispatch($order);
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }
}

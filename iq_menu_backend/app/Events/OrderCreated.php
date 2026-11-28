<?php

namespace App\Events;

use App\Models\Order;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrderCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Order $order
    ) {}

    public function broadcastOn(): array
    {
        // Private: the payload contains customer details. Authorization rules are in routes/channels.php.
        return [
            new PrivateChannel('branch.'.$this->order->branch_id),
            new PrivateChannel('restaurant.'.$this->order->restaurant_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'order.created';
    }

    public function broadcastWith(): array
    {
        $this->order->loadMissing(['items', 'table']);

        return [
            'id' => $this->order->id,
            'branch_id' => $this->order->branch_id,
            'restaurant_id' => $this->order->restaurant_id,
            'table_id' => $this->order->table_id,

            'customer_name' => $this->order->customer_name,
            'customer_phone_number' => $this->order->customer_phone_number,
            'address' => $this->order->address,
            'description' => $this->order->description,

            'order_type' => $this->order->order_type,
            'status' => $this->order->status,
            'subtotal' => $this->order->subtotal,
            'meal_discount_total' => $this->order->meal_discount_total,
            'promo_code' => $this->order->promo_code,
            'promo_discount_amount' => $this->order->promo_discount_amount,
            'total_price' => $this->order->total_price,

            'table' => $this->order->table,

            'items' => $this->order->items->map(fn ($item) => [
                'id' => $item->id,
                'meal_id' => $item->meal_id,
                'meal_name' => $item->meal_name,
                'quantity' => $item->quantity,
                'original_unit_price' => $item->original_unit_price,
                'discount_amount' => $item->discount_amount,
                'unit_price' => $item->unit_price,
                'selected_options' => $item->selected_options,
                'total_price' => $item->total_price,
            ])->values()->all(),

            'created_at' => $this->order->created_at?->toISOString(),
        ];
    }
}

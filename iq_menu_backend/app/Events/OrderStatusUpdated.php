<?php

namespace App\Events;

use App\Models\Order;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Pushes an order's new status to the customer's tracking page.
 */
class OrderStatusUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Order $order
    ) {}

    /**
     * A public channel: customers are not logged in. The channel name contains the order's
     * secret tracking token, so only someone holding the tracking link can subscribe,
     * and the payload never includes the phone number or address.
     *
     * @return array<int, Channel>
     */
    public function broadcastOn(): array
    {
        return [
            new Channel(self::channelName($this->order->tracking_token)),
        ];
    }

    public function broadcastAs(): string
    {
        return 'order.status-updated';
    }

    /**
     * @return array{status: string, order_type: string, updated_at: string|null, status_changes: list<array{status: string, at: string|null}>}
     */
    public function broadcastWith(): array
    {
        $tracking = $this->order->toTrackingArray();

        return [
            'status' => $tracking['status'],
            'order_type' => $tracking['order_type'],
            'updated_at' => $tracking['updated_at'],
            'status_changes' => $tracking['status_changes'],
        ];
    }

    public static function channelName(string $trackingToken): string
    {
        return 'order-tracking.'.$trackingToken;
    }
}

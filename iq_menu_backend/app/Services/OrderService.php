<?php

namespace App\Services;

use App\Enums\OrderType;
use App\Events\OrderCreated;
use App\Exceptions\RestaurantUnavailableException;
use App\Models\Branch;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Restaurant;
use App\Models\Table;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(
        private OrderPricingService $orderPricingService,
        private DeliveryCoverageService $deliveryCoverageService
    ) {}

    public function create(
        array $data,
        Restaurant $restaurant,
        Branch $branch
    ): Order {
        $order = DB::transaction(function () use ($data, $restaurant, $branch) {
            if ($branch->restaurant_id !== $restaurant->id) {
                throw ValidationException::withMessages([
                    'branch' => 'The selected branch does not belong to this restaurant.',
                ]);
            }

            $restaurant = $this->lockRestaurantForOrdering($restaurant->id, $data['order_type']);
            $branch = $this->lockBranchForOrdering($branch->id, $restaurant, $data['order_type']);

            return $this->createOrder(
                data: $data,
                restaurant: $restaurant,
                branch: $branch,
                table: null,
                orderType: $data['order_type']
            );
        });
        $this->broadcastOrderCreated($order);

        return $order;
    }

    public function createDineIn(
        array $data,
        Table $table
    ): Order {
        $order = DB::transaction(function () use ($data, $table) {
            $table->loadMissing('branch.restaurant');

            $branch = $table->branch;

            if (! $branch) {
                throw ValidationException::withMessages([
                    'table' => 'This table is not associated with a branch.',
                ]);
            }

            $restaurant = $branch->restaurant;

            if (! $restaurant) {
                throw ValidationException::withMessages([
                    'table' => 'This table is not associated with a restaurant.',
                ]);
            }

            $restaurant = $this->lockRestaurantForOrdering($restaurant->id, OrderType::DineIn->value);

            return $this->createOrder(
                data: $data,
                restaurant: $restaurant,
                branch: $branch,
                table: $table,
                orderType: 'dine_in'
            );
        });
        $this->broadcastOrderCreated($order);

        return $order;
    }

    /**
     * Re-reads the restaurant inside the order transaction with a shared lock and refuses the
     * order when it is not accepting orders (platform status or manual closure).
     * The shared lock lets orders run concurrently but makes a concurrent "close" wait,
     * so no order can slip in after the restaurant was closed.
     *
     * @throws RestaurantUnavailableException
     */
    private function lockRestaurantForOrdering(string $restaurantId, string $orderType): Restaurant
    {
        $restaurant = Restaurant::whereKey($restaurantId)->sharedLock()->firstOrFail();

        $restaurant->ensureAcceptsOrders();

        // Business type (e.g. cloud kitchens deliver only) and plan (dine-in needs tables).
        if (! $restaurant->allowsOrderType($orderType)) {
            throw ValidationException::withMessages([
                'order_type' => 'This restaurant does not accept this order type.',
            ]);
        }

        return $restaurant;
    }

    /**
     * Re-reads the branch inside the order transaction (shared lock, like the restaurant) and
     * refuses delivery while the admin has switched it off for this branch, so a concurrent
     * "delivery off" can't let a delivery order slip in.
     *
     * @throws ValidationException
     */
    private function lockBranchForOrdering(string $branchId, Restaurant $restaurant, string $orderType): Branch
    {
        $branch = Branch::whereKey($branchId)->sharedLock()->firstOrFail();
        $branch->setRelation('restaurant', $restaurant);

        if (! $branch->allowsOrderType($orderType)) {
            throw ValidationException::withMessages([
                'order_type' => $orderType === OrderType::Delivery->value
                    ? 'Delivery is not available at this branch at the moment.'
                    : 'This branch does not accept this order type.',
            ]);
        }

        return $branch;
    }

    /**
     * Notifies the live dashboards. The order is already committed at this point, so a broadcast
     * failure (e.g. Reverb unreachable) is only logged: failing the request would make the
     * customer resubmit and create duplicate orders.
     */
    private function broadcastOrderCreated(Order $order): void
    {
        try {
            broadcast(new OrderCreated($order));
        } catch (\Throwable $e) {
            report($e);
        }
    }

    private function createOrder(
        array $data,
        Restaurant $restaurant,
        Branch $branch,
        ?Table $table,
        string $orderType
    ): Order {
        // Delivery coverage and fee come only from the branch's settings, never from the request.
        $delivery = $orderType === OrderType::Delivery->value
            ? $this->deliveryCoverageService->resolve($branch, (string) ($data['delivery_area_id'] ?? ''))
            : null;

        $pricing = $this->orderPricingService->calculate(
            restaurant: $restaurant,
            items: $data['items'],
            promoCode: $data['promo_code'] ?? null,
            customerPhoneNumber: $data['customer_phone_number'] ?? null,
            lockPromoCode: true,
            deliveryFee: $delivery['delivery_fee'] ?? 0,
            orderType: $orderType
        );

        $order = Order::create([
            'restaurant_id' => $restaurant->id,
            'branch_id' => $branch->id,
            'table_id' => $table?->id,
            'address' => $data['address'] ?? null,
            'delivery_area_id' => $delivery['area']->id ?? null,
            'delivery_area_name' => isset($delivery['area']) ? $delivery['area']->fullName() : null,
            'delivery_fee' => $pricing['delivery_fee'],
            'customer_name' => $data['customer_name'],
            'customer_phone_number' => isset($data['customer_phone_number']) ? trim($data['customer_phone_number']) : null,
            'description' => $data['description'] ?? null,
            'arrival_minutes' => $orderType === OrderType::Pickup->value ? ($data['arrival_minutes'] ?? null) : null,
            'order_type' => $orderType,
            'status' => 'pending',
            'subtotal' => $pricing['subtotal'],
            'meal_discount_total' => $pricing['meal_discount_total'],
            'promo_code_id' => $pricing['promo_code']?->id,
            'promo_code' => $pricing['promo_code']?->code,
            'promo_discount_amount' => $pricing['promo_discount_amount'],
            'total_price' => $pricing['total_price'],
        ]);

        foreach ($pricing['items'] as $line) {
            OrderItem::create([
                'order_id' => $order->id,
                'meal_id' => $line['meal']->id,
                'meal_name' => $line['meal']->name,
                'quantity' => $line['quantity'],
                'original_unit_price' => $line['original_unit_price'],
                'discount_id' => $line['discount_id'],
                'discount_amount' => $line['discount_amount'],
                'unit_price' => $line['unit_price'],
                'selected_options' => $line['selected_options'],
                'total_price' => $line['total_price'],
            ]);
        }

        return $order->load(['items', 'table']);
    }
}

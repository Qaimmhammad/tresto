<?php

use App\Enums\SubscriptionType;
use App\Events\OrderStatusUpdated;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Meal;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Models\Table;
use App\Models\User;
use Illuminate\Broadcasting\Channel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Track Resto', 'slug' => 'track-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    RestaurantSetting::create([
        'restaurant_id' => $this->restaurant->id,
        'primary_color' => '#B42318',
        'logo_url' => 'https://cdn.example.com/logo.png',
        'title' => 'Track Resto',
    ]);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street 1', 'restaurant_id' => $this->restaurant->id]);
    $category = Category::create(['name' => 'Food', 'restaurant_id' => $this->restaurant->id]);
    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id,
        'category_id' => $category->id,
        'name' => 'Burger',
        'price' => 5000,
    ]);
    $this->employee = User::create([
        'name' => 'Staff',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]);
});

function placeTrackedOrder(array $extra = []): Order
{
    $response = test()->postJson('/api/branches/orders/'.test()->branch->id, [
        'order_type' => 'delivery',
        'customer_name' => 'Ali',
        'customer_phone_number' => '07701234567',
        'address' => 'Secret Street 9',
        'delivery_area_id' => deliverableAreaId(test()->branch),
        'items' => [['meal_id' => test()->meal->id, 'quantity' => 2]],
        ...$extra,
    ])->assertCreated();

    expect($response->json('data.tracking_token'))->toBeString()->toHaveLength(40);

    return Order::findOrFail($response->json('data.id'));
}

function changeOrderStatus(Order $order, string $status)
{
    Sanctum::actingAs(test()->employee);

    return test()->patchJson("/api/orders/{$order->id}", ['status' => $status]);
}

it('gives every new order a unique tracking token and a first status entry', function () {
    $first = placeTrackedOrder();
    $second = placeTrackedOrder();

    expect($first->tracking_token)->not->toBe($second->tracking_token)
        ->and($first->statusChanges()->pluck('status')->all())->toBe(['pending']);
});

it('returns the tracking token for dine-in orders too', function () {
    $table = Table::create(['branch_id' => $this->branch->id, 'table_number' => '7', 'qr_code' => 'https://eatro.org/t/x']);

    $response = $this->postJson("/api/t/{$table->id}/orders", [
        'customer_name' => 'Ali',
        'items' => [['meal_id' => $this->meal->id, 'quantity' => 1]],
    ])->assertCreated();

    $this->getJson('/api/order-tracking/'.$response->json('data.tracking_token'))
        ->assertOk()
        ->assertJsonPath('data.order_type', 'dine_in')
        ->assertJsonPath('data.table_number', '7');
});

it('shows a customer-safe view of the order to anyone with the tracking link', function () {
    $order = placeTrackedOrder();

    $response = $this->getJson("/api/order-tracking/{$order->tracking_token}")
        ->assertOk()
        ->assertJsonPath('data.order_number', $order->order_number)
        ->assertJsonPath('data.order_type', 'delivery')
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.total_price', 10000)
        ->assertJsonPath('data.restaurant.name', 'Track Resto')
        ->assertJsonPath('data.restaurant.logo_url', 'https://cdn.example.com/logo.png')
        ->assertJsonPath('data.items.0.meal_name', 'Burger')
        ->assertJsonPath('data.items.0.quantity', 2)
        ->assertJsonPath('data.status_changes.0.status', 'pending');

    $body = $response->getContent();

    expect($body)->not->toContain('07701234567')
        ->and($body)->not->toContain('Secret Street 9')
        ->and($response->json('data'))->not->toHaveKeys(['id', 'restaurant_id', 'branch_id', 'customer_phone_number', 'address']);
});

it('returns 404 for an unknown tracking token', function () {
    placeTrackedOrder();

    $this->getJson('/api/order-tracking/not-a-real-token')->assertNotFound();
});

it('records the history and broadcasts every status change on the order tracking channel', function () {
    $order = placeTrackedOrder();
    Event::fake([OrderStatusUpdated::class]);

    changeOrderStatus($order, 'accepted')->assertOk();
    changeOrderStatus($order, 'preparing')->assertOk();

    Event::assertDispatchedTimes(OrderStatusUpdated::class, 2);
    Event::assertDispatched(OrderStatusUpdated::class, function (OrderStatusUpdated $event) use ($order): bool {
        $channels = $event->broadcastOn();
        $payload = $event->broadcastWith();

        return $channels[0] instanceof Channel
            && $channels[0]->name === "order-tracking.{$order->tracking_token}"
            && $event->broadcastAs() === 'order.status-updated'
            && $payload['status'] === 'preparing'
            && array_column($payload['status_changes'], 'status') === ['pending', 'accepted', 'preparing']
            && ! array_key_exists('customer_phone_number', $payload);
    });

    expect($order->fresh()->statusChanges()->pluck('status')->all())->toBe(['pending', 'accepted', 'preparing']);
});

it('does not broadcast when an order is saved without a status change', function () {
    $order = placeTrackedOrder();
    Event::fake([OrderStatusUpdated::class]);

    $order->update(['description' => 'Extra napkins']);

    Event::assertNotDispatched(OrderStatusUpdated::class);
});

it('still updates the status when broadcasting fails', function () {
    $order = placeTrackedOrder();

    Event::listen(OrderStatusUpdated::class, function (): void {
        throw new RuntimeException('Reverb is down');
    });

    changeOrderStatus($order, 'accepted')->assertOk();

    expect($order->fresh()->status)->toBe('accepted');
});

it('only allows delivery orders to be marked as out for delivery', function () {
    $pickup = placeTrackedOrder(['order_type' => 'pickup', 'address' => null]);

    foreach (['accepted', 'preparing', 'ready'] as $status) {
        changeOrderStatus($pickup, $status)->assertOk();
    }

    changeOrderStatus($pickup, 'delivering')->assertUnprocessable();
    changeOrderStatus($pickup, 'completed')->assertOk();

    $delivery = placeTrackedOrder();

    foreach (['accepted', 'preparing', 'ready', 'delivering', 'completed'] as $status) {
        changeOrderStatus($delivery, $status)->assertOk();
    }
});

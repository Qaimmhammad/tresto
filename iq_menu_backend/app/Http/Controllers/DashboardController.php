<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Meal;
use App\Models\Order;
use App\Models\Table;
use App\Models\User;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;

class DashboardController extends Controller
{
    public function summary(Request $request)
    {
        $user = $request->user();
        $restaurantId = $user->restaurant_id;

        // Rejected and cancelled orders never brought in money.
        $revenueOrders = fn () => Order::where('restaurant_id', $restaurantId)
            ->whereNotIn('status', ['rejected', 'cancelled']);

        // Same periods as the orders list (OrderController::getOrders), so each figure matches
        // the list it links to.
        $sales = function (callable $period) use ($revenueOrders) {
            $query = $period($revenueOrders());

            return [
                'revenue' => (int) (clone $query)->sum('total_price'),
                'orders' => (clone $query)->count(),
            ];
        };

        $allTimeCount = $revenueOrders()->count();

        return response()->json([
            // Money figures are for the restaurant admin only.
            'sales' => $user->role !== 'admin' ? null : [
                'today' => $sales(fn ($query) => $query->whereDate('created_at', now()->toDateString())),
                'week' => $sales(fn ($query) => $query->whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])),
                'month' => $sales(fn ($query) => $query->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])),
                'average_order_value' => $allTimeCount > 0
                    ? intdiv((int) $revenueOrders()->sum('total_price'), $allTimeCount)
                    : 0,
            ],

            'mealsCount' => Meal::where(
                'restaurant_id',
                $restaurantId
            )->count(),

            'branchesCount' => Branch::where(
                'restaurant_id',
                $restaurantId
            )->count(),

            'employeesCount' => User::where(
                'restaurant_id',
                $restaurantId
            )->count(),

            'tablesCount' => Table::whereHas(
                'branch',
                function ($query) use ($restaurantId) {
                    $query->where('restaurant_id', $restaurantId);
                }
            )->count(),

            'ordersCount' => Order::where(
                'restaurant_id',
                $restaurantId
            )->count(),

            'ordersCountToday' => Order::where(
                'restaurant_id',
                $restaurantId
            )->whereDate('created_at', Date::today())->count(),

            'mostOrderedItems' => OrderItem::whereHas(
                'order.branch',
                function ($query) use ($restaurantId) {
                    $query->where(
                        'restaurant_id',
                        $restaurantId
                    );
                }
            )
                ->select('meal_id')
                ->selectRaw('SUM(quantity) as orders_count')
                ->groupBy('meal_id')
                ->orderByDesc('orders_count')
                ->with('meal:id,name')
                ->limit(5)
                ->get(),
        ]);
    }

    public function branch_manager_dashboard(Request $request)
    {
        $user = $request->user();

        if(!$user.in_array(["admin" , "branch_manager"]));

        $response = [
            "" => ""
        ];
    }
}

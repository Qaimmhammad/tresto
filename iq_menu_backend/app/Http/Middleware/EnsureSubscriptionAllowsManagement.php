<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Central read-only guard for restaurants on a plan without management rights (the free plan).
 *
 * It runs on every API request. Staff of such a restaurant may read anything, but every write
 * request is refused unless its route is on the allow-list. Because this is an allow-list,
 * new write routes are blocked for free restaurants by default.
 */
class EnsureSubscriptionAllowsManagement
{
    /**
     * Write routes free restaurants may still use: signing out, editing one's own account, handling incoming orders
     * (including the real-time channel authorization), the temporary open/close switch,
     * delivery-area coverage (without it delivery orders cannot be placed), and the public
     * customer / registration routes.
     */
    private const ALLOWED_ROUTE_NAMES = [
        'logout',
        // Staff can always change their own name, username and password.
        'account.update',
        'orders.status',
        'broadcasting.auth',
        'restaurant.availability',
        'login',
        'password.forgot',
        'password.reset',
        'restaurant.store',
        'orders.store',
        'orders.dine-in',
        'orders.quote',
        // Delivery coverage keeps delivery orders (allowed on every plan) possible at all.
        'branches.delivery-settings.update',
        // Switching delivery off/on is like the temporary open/close switch.
        'branches.delivery-availability',
        'branches.delivery-availability.all',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if (
            $request->isMethodSafe()
            || in_array($request->route()?->getName(), self::ALLOWED_ROUTE_NAMES, true)
        ) {
            return $next($request);
        }

        $user = $request->user('sanctum');

        if (! $user instanceof User || $user->isPlatformAdmin() || $user->restaurant === null) {
            return $next($request);
        }

        $plan = $user->restaurant->currentPlan();

        if (! $plan->allowsManagement()) {
            return response()->json([
                'message' => 'Your current plan does not allow this action. Please subscribe to continue.',
                'code' => 'subscription_required',
                'subscription_type' => $plan->value,
            ], 403);
        }

        return $next($request);
    }
}

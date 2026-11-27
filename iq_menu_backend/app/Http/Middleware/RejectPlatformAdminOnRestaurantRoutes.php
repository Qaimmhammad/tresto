<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Keeps platform administration separate from restaurant-level permissions: a platform-admin
 * token may only be used on /api/platform-admin/* routes, never on restaurant routes
 * (several of which only check `auth:sanctum` and act on the user's restaurant).
 */
class RejectPlatformAdminOnRestaurantRoutes
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->bearerToken() === null || $request->is('api/platform-admin', 'api/platform-admin/*')) {
            return $next($request);
        }

        $user = $request->user('sanctum');

        if ($user instanceof User && $user->isPlatformAdmin()) {
            return response()->json(['message' => 'forbidden'], 403);
        }

        return $next($request);
    }
}

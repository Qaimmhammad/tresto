<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Table management (and therefore QR dine-in) is only available on plans that include tables.
 * Must run after `auth:sanctum`.
 */
class EnsurePlanAllowsTables
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $subscriptionType = $user instanceof User ? $user->restaurant?->subscription_type : null;

        if ($subscriptionType === null || ! $subscriptionType->allowsTables()) {
            return response()->json([
                'message' => 'Tables and QR ordering are not included in your current plan.',
                'code' => 'plan_feature_unavailable',
                'feature' => 'tables',
                'subscription_type' => $subscriptionType?->value,
            ], 403);
        }

        return $next($request);
    }
}

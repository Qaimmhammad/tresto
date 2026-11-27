<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Protects every platform-admin API route. Must run after `auth:sanctum`.
 *
 * The user must have the platform_admin role AND the request must use a token issued by the
 * platform-admin login (explicit `platform-admin` ability, not the wildcard restaurant tokens carry).
 */
class EnsurePlatformAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $token = $user?->currentAccessToken();

        $isPlatformToken = $token instanceof PersonalAccessToken
            && in_array(User::PLATFORM_ADMIN_TOKEN_ABILITY, $token->abilities ?? [], true);

        if (! $user instanceof User || ! $user->isPlatformAdmin() || ! $isPlatformToken) {
            return response()->json(['message' => 'forbidden'], 403);
        }

        return $next($request);
    }
}

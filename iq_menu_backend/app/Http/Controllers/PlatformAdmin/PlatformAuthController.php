<?php

namespace App\Http\Controllers\PlatformAdmin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class PlatformAuthController extends Controller
{
    /** Platform-admin tokens expire; restaurant tokens are unaffected. */
    private const TOKEN_LIFETIME_HOURS = 12;

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_name' => ['required', 'string', 'max:50'],
            'password' => ['required', 'string', 'max:255'],
        ]);

        $user = User::where('user_name', $validated['user_name'])
            ->where('role', User::ROLE_PLATFORM_ADMIN)
            ->first();

        // Same response for unknown user, wrong password and non-platform users.
        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials.'], 401);
        }

        $expiresAt = now()->addHours(self::TOKEN_LIFETIME_HOURS);

        $token = $user->createToken(
            'platform-admin',
            [User::PLATFORM_ADMIN_TOKEN_ABILITY],
            $expiresAt
        )->plainTextToken;

        return response()->json([
            'message' => 'Logged in successfully.',
            'token' => $token,
            'expires_at' => $expiresAt->toIso8601String(),
            'user' => $user,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }
}

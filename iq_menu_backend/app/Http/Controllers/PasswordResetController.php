<?php

namespace App\Http\Controllers;

use App\Mail\ResetPasswordMail;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

/**
 * "Forgot password" for restaurant staff who saved an email on their account. Staff without an
 * email are reset by a platform admin (the frontend points them to support on WhatsApp).
 *
 * Tokens live in password_reset_tokens, keyed by user_name, stored hashed, and expire after
 * TOKEN_LIFETIME_MINUTES. A new request replaces the previous token.
 */
class PasswordResetController extends Controller
{
    public const TOKEN_LIFETIME_MINUTES = 60;

    /**
     * Always answers the same way, so the form cannot be used to find out which emails exist.
     */
    public function sendResetLink(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $user = User::where('email', mb_strtolower(trim($validated['email'])))
            ->whereNotNull('restaurant_id')
            ->first();

        if ($user !== null && ! $user->isPlatformAdmin()) {
            $token = Str::random(64);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['user_name' => $user->user_name],
                ['token' => Hash::make($token), 'created_at' => now()],
            );

            $resetUrl = config('app.frontend_url').'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $user->email,
            ]);

            try {
                Mail::to($user->email)->send(new ResetPasswordMail($user, $resetUrl, self::TOKEN_LIFETIME_MINUTES));
            } catch (\Throwable $exception) {
                // Still answer normally; the owner can ask support, and the failure is in the log.
                Log::error('Password reset email could not be sent.', [
                    'user_id' => $user->id,
                    'error' => $exception->getMessage(),
                ]);
            }
        }

        return response()->json([
            'message' => 'If this email belongs to an account, a reset link has been sent to it.',
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::where('email', mb_strtolower(trim($validated['email'])))
            ->whereNotNull('restaurant_id')
            ->first();

        $record = $user === null
            ? null
            : DB::table('password_reset_tokens')->where('user_name', $user->user_name)->first();

        $isValid = $record !== null
            && $record->created_at !== null
            && now()->subMinutes(self::TOKEN_LIFETIME_MINUTES)->lessThan($record->created_at)
            && Hash::check($validated['token'], $record->token);

        if (! $isValid || $user->isPlatformAdmin()) {
            return response()->json([
                'message' => 'This password reset link is invalid or has expired.',
                'code' => 'invalid_reset_token',
            ], 422);
        }

        DB::transaction(function () use ($user, $validated) {
            $user->forceFill(['password' => Hash::make($validated['password'])])->save();

            DB::table('password_reset_tokens')->where('user_name', $user->user_name)->delete();

            // Whoever knew the old password is signed out everywhere.
            $user->tokens()->delete();
        });

        return response()->json([
            'message' => 'Password has been reset successfully.',
        ]);
    }
}

<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'user_name', 'email', 'phone', 'password', 'restaurant_id', 'branch_id', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    use HasApiTokens, HasFactory , HasUlids , Notifiable;

    /*
    | Platform admins manage the whole platform and belong to no restaurant.
    | This role is never assignable through the API; use `php artisan platform-admin:create`.
    */
    public const ROLE_PLATFORM_ADMIN = 'platform_admin';

    /** Sanctum ability carried only by tokens issued from the platform-admin login. */
    public const PLATFORM_ADMIN_TOKEN_ABILITY = 'platform-admin';

    public function isPlatformAdmin(): bool
    {
        return $this->role === self::ROLE_PLATFORM_ADMIN;
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }
}

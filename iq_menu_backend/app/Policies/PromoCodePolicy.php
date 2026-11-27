<?php

namespace App\Policies;

use App\Models\PromoCode;
use App\Models\User;

class PromoCodePolicy
{
    private const MANAGER_ROLES = ['admin', 'branch_manager'];

    public function viewAny(User $user): bool
    {
        return in_array($user->role, self::MANAGER_ROLES, true);
    }

    public function view(User $user, PromoCode $promoCode): bool
    {
        return $this->manages($user, $promoCode);
    }

    public function create(User $user): bool
    {
        return in_array($user->role, self::MANAGER_ROLES, true) && $user->restaurant_id !== null;
    }

    public function update(User $user, PromoCode $promoCode): bool
    {
        return $this->manages($user, $promoCode);
    }

    public function delete(User $user, PromoCode $promoCode): bool
    {
        return $this->manages($user, $promoCode);
    }

    private function manages(User $user, PromoCode $promoCode): bool
    {
        return in_array($user->role, self::MANAGER_ROLES, true)
            && $user->restaurant_id === $promoCode->restaurant_id;
    }
}

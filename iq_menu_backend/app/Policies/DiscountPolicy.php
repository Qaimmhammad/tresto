<?php

namespace App\Policies;

use App\Models\Discount;
use App\Models\User;

class DiscountPolicy
{
    private const MANAGER_ROLES = ['admin', 'branch_manager'];

    public function viewAny(User $user): bool
    {
        return in_array($user->role, self::MANAGER_ROLES, true);
    }

    public function view(User $user, Discount $discount): bool
    {
        return $this->manages($user, $discount);
    }

    public function create(User $user): bool
    {
        return in_array($user->role, self::MANAGER_ROLES, true) && $user->restaurant_id !== null;
    }

    public function update(User $user, Discount $discount): bool
    {
        return $this->manages($user, $discount);
    }

    public function delete(User $user, Discount $discount): bool
    {
        return $this->manages($user, $discount);
    }

    private function manages(User $user, Discount $discount): bool
    {
        return in_array($user->role, self::MANAGER_ROLES, true)
            && $user->restaurant_id === $discount->restaurant_id;
    }
}

<?php

use App\Models\Branch;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

/*
| Live orders for the whole restaurant: the admin orders dashboard.
*/
Broadcast::channel('restaurant.{restaurantId}', function (User $user, string $restaurantId) {
    return $user->role === 'admin'
        && (string) $user->restaurant_id === $restaurantId;
});

/*
| Live orders for one branch: staff assigned to that branch, or the admin of the
| restaurant that owns it.
*/
Broadcast::channel('branch.{branchId}', function (User $user, string $branchId) {
    if ((string) $user->branch_id === $branchId) {
        return true;
    }

    if ($user->role !== 'admin') {
        return false;
    }

    $branch = Branch::find($branchId);

    return $branch !== null
        && (string) $branch->restaurant_id === (string) $user->restaurant_id;
});

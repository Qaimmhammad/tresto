<?php

namespace App\Enums;

/**
 * Resources whose count is limited by the subscription plan (see SubscriptionType::limit()).
 */
enum PlanResource: string
{
    case Meals = 'meals';
    case Branches = 'branches';
}

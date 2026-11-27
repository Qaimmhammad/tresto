<?php

namespace App\Enums;

/**
 * The restaurant's subscription plan. Only platform admins can change it.
 *
 * Every plan limit lives here; the backend enforces them and exposes them to the frontend
 * through Restaurant::$plan_features, so they are never duplicated in the UI.
 * Keep labels in sync with tresto-frontend/src/models/restaurant-account.ts.
 */
enum SubscriptionType: string
{
    case Free = 'free';
    case Basic = 'basic';
    case Pro = 'pro';

    public function arabicLabel(): string
    {
        return match ($this) {
            self::Free => 'مجاني',
            self::Basic => 'أساسي',
            self::Pro => 'احترافي',
        };
    }

    public function englishLabel(): string
    {
        return match ($this) {
            self::Free => 'Free',
            self::Basic => 'Basic',
            self::Pro => 'Pro',
        };
    }

    /**
     * Free restaurants are read-only: they can register and look around, but not create,
     * edit or delete anything (except the small allow-list in EnsureSubscriptionAllowsManagement).
     */
    public function allowsManagement(): bool
    {
        return $this !== self::Free;
    }

    /**
     * Maximum number of a resource the plan allows; null means unlimited.
     */
    public function limit(PlanResource $resource): ?int
    {
        return match ($resource) {
            PlanResource::Meals => match ($this) {
                self::Free => 0,
                self::Basic => 30,
                self::Pro => null,
            },
            PlanResource::Branches => match ($this) {
                self::Free => 0,
                self::Basic => 1,
                self::Pro => 3,
            },
        };
    }

    /**
     * Tables, their QR codes and dine-in ordering.
     */
    public function allowsTables(): bool
    {
        return $this === self::Pro;
    }

    /**
     * @return list<OrderType>
     */
    public function allowedOrderTypes(): array
    {
        return $this->allowsTables()
            ? [OrderType::Pickup, OrderType::Delivery, OrderType::DineIn]
            : [OrderType::Pickup, OrderType::Delivery];
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}

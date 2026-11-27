<?php

namespace App\Enums;

/**
 * Platform-level restaurant status. Only platform admins can change it.
 * Keep in sync with tresto-frontend/src/models/restaurant-account.ts.
 */
enum RestaurantStatus: string
{
    case Active = 'active';
    case Suspended = 'suspended';
    case Inactive = 'inactive';

    public function arabicLabel(): string
    {
        return match ($this) {
            self::Active => 'نشط',
            self::Suspended => 'موقوف',
            self::Inactive => 'غير نشط',
        };
    }

    public function englishLabel(): string
    {
        return match ($this) {
            self::Active => 'Active',
            self::Suspended => 'Suspended',
            self::Inactive => 'Inactive',
        };
    }

    /**
     * Whether the restaurant's staff may sign in and the restaurant may operate at all.
     */
    public function allowsOperation(): bool
    {
        return $this === self::Active;
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}

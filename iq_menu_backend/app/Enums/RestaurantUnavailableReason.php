<?php

namespace App\Enums;

/**
 * Why a restaurant is not accepting orders right now.
 * Add new causes here (e.g. OutsideBusinessHours) when scheduled hours are introduced.
 */
enum RestaurantUnavailableReason: string
{
    case Suspended = 'suspended';
    case Inactive = 'inactive';
    case TemporarilyClosed = 'temporarily_closed';

    public function message(): string
    {
        return match ($this) {
            self::Suspended => 'This restaurant is currently suspended and cannot accept orders.',
            self::Inactive => 'This restaurant is inactive and cannot accept orders.',
            self::TemporarilyClosed => 'This restaurant is temporarily closed and is not accepting orders right now.',
        };
    }
}

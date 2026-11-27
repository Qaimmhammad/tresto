<?php

namespace App\Enums;

enum OrderType: string
{
    case Pickup = 'pickup';
    case Delivery = 'delivery';
    case DineIn = 'dine_in';

    public function arabicLabel(): string
    {
        return match ($this) {
            self::Pickup => 'استلام من المطعم',
            self::Delivery => 'توصيل',
            self::DineIn => 'داخل المطعم',
        };
    }
}

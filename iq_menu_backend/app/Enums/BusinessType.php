<?php

namespace App\Enums;

/**
 * The kind of business a restaurant account represents.
 *
 * Stored as a plain string column (not a database ENUM) so new types only need a new case here.
 * Keep in sync with tresto-frontend/src/models/business-type.ts.
 */
enum BusinessType: string
{
    case Restaurant = 'restaurant';
    case Cafe = 'cafe';
    case Bakery = 'bakery';
    case DessertShop = 'dessert_shop';
    case JuiceIceCreamShop = 'juice_ice_cream_shop';
    case CloudKitchen = 'cloud_kitchen';

    public function label(string $locale = 'ar'): string
    {
        return $locale === 'en' ? $this->englishLabel() : $this->arabicLabel();
    }

    public function arabicLabel(): string
    {
        return match ($this) {
            self::Restaurant => 'مطعم',
            self::Cafe => 'مقهى',
            self::Bakery => 'مخبز',
            self::DessertShop => 'محل حلويات',
            self::JuiceIceCreamShop => 'محل عصائر وآيس كريم',
            self::CloudKitchen => 'مطبخ سحابي',
        };
    }

    public function englishLabel(): string
    {
        return match ($this) {
            self::Restaurant => 'Restaurant',
            self::Cafe => 'Cafe',
            self::Bakery => 'Bakery',
            self::DessertShop => 'Dessert Shop',
            self::JuiceIceCreamShop => 'Juice & Ice Cream Shop',
            self::CloudKitchen => 'Cloud Kitchen',
        };
    }

    /**
     * Order types this kind of business can take, before plan limits are applied.
     * Cloud kitchens have no dining room or counter, so they only deliver.
     *
     * @return list<OrderType>
     */
    public function allowedOrderTypes(): array
    {
        return match ($this) {
            self::CloudKitchen => [OrderType::Delivery],
            default => [OrderType::Pickup, OrderType::Delivery, OrderType::DineIn],
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}

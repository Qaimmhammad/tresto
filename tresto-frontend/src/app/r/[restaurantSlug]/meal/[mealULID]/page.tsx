import { notFound } from "next/navigation";

import { getMeal } from "@/api/meals/meals";
import getRestaurantBySlug from "@/api/restaurant/get-restaurant-by-slug";
import MealDetailsClient from "@/app/components/meal-details-client";
import { getUnavailableMessage } from "@/models/restaurant-account";

type MealPageProps = {
    params: Promise<{
        restaurantSlug: string;
        mealULID: string;
    }>;
};

export default async function MealPage({
    params,
}: MealPageProps) {
    const { restaurantSlug, mealULID } =
        await params;

    const [meal, restaurantData] = await Promise.all([
        getMeal(mealULID).catch(() => null),
        getRestaurantBySlug(restaurantSlug),
    ]);

    if (!meal) {
        notFound();
    }

    const availability = restaurantData.restaurant.availability;

    return (
        <main
            dir="rtl"
            className="min-h-screen bg-ui-menu-bg"
        >
            <MealDetailsClient
                meal={meal}
                menuHref={`/r/${restaurantSlug}`}
                acceptsOrders={availability?.accepts_orders ?? true}
                unavailableMessage={getUnavailableMessage(availability?.reason)}
            />
        </main>
    );
}

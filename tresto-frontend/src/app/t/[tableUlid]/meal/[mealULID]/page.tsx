import { notFound } from "next/navigation";

import { getMeal } from "@/api/meals/meals";
import getRestaurantBySlug from "@/api/restaurant/get-restaurant-by-slug";
import MealDetailsClient from "@/app/components/meal-details-client";
import { getUnavailableMessage } from "@/models/restaurant-account";
import { resolveTableAction } from "../../resolve-table-action";

type MealPageProps = {
    params: Promise<{
        tableUlid: string;
        mealULID: string;
    }>;
};

export default async function MealPage({
    params,
}: MealPageProps) {
    const { tableUlid, mealULID } =
        await params;

    const [meal, table] = await Promise.all([
        getMeal(mealULID).catch(() => null),
        resolveTableAction(tableUlid).catch(() => null),
    ]);

    if (!meal || !table) {
        notFound();
    }

    const restaurantData = await getRestaurantBySlug(table.restaurant_slug);
    const availability = restaurantData.restaurant.availability;

    return (
        <main
            dir="rtl"
            className="min-h-screen bg-ui-menu-bg"
        >
            <MealDetailsClient
                meal={meal}
                menuHref={`/t/${tableUlid}`}
                acceptsOrders={availability?.accepts_orders ?? true}
                unavailableMessage={getUnavailableMessage(availability?.reason)}
            />
        </main>
    );
}

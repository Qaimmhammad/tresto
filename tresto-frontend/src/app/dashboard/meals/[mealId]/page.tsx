
import { notFound } from "next/navigation";

import { getMeal } from "@/api/meals/meals";
import UpdateMealClient from "./update-meal-client";

type PageProps = {
    params: Promise<{
        mealId: string;
    }>;
};

export default async function UpdateMealPage({
    params,
}: PageProps) {
    const { mealId } = await params;

    let meal;

    try {
        meal = await getMeal(mealId);
    } catch {
        notFound();
    }

    if (!meal) {
        notFound();
    }

    return (
        <main className="min-h-screen p-6" dir="rtl">
            <UpdateMealClient meal={meal} />
        </main>
    );
}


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
        <main className="mx-auto w-full max-w-[1192px] space-y-6 px-4 py-6 sm:px-6 lg:px-8" dir="rtl">
            <UpdateMealClient meal={meal} />
        </main>
    );
}

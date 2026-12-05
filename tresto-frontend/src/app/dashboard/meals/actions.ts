"use server";
import { CreateMealPayload, getRestaurantMeals, updateMeal , UpdateMealPayload, updateMealAvailability } from "@/api/meals/meals";
import { createMeal } from "@/api/meals/meals";
import serverFetch from "@/api/server-client";
import { uploadMealImage } from "@/helpers/upload-image";
import { getCurrentUser } from "@/app/api/auth/user";
import Meal from "@/models/meal-model";


export async function getMealsAction() : Promise<Meal[]> {
    const response = await getRestaurantMeals();
    return response.data.map((meal) => ({
        id: meal.id,
        restaurantId: meal.restaurant_id,
        name: meal.name,
        description: meal.description,
        price: meal.price,
        categoryId: meal.category_id,
        imageUrl: meal.image_url,
        isAvailable: meal.is_available,
        options: meal.options ?? [],
    }));
}

export async function createMealAction(
    data: CreateMealPayload
) {
    return await createMeal(data);
}

export async function uploadMealImageAction(
    image: File
): Promise<string> {
    // Uploads go straight to object storage (not through Laravel), so check here that the caller is
    // a signed-in restaurant user whose plan allows editing, before anything is stored.
    const currentUser = await getCurrentUser();

    if (!currentUser?.restaurant) {
        throw new Error("يرجى تسجيل الدخول أولاً.");
    }

    if (!currentUser.restaurant.plan_features.allows_management) {
        throw new Error("الباقة المجانية للعرض فقط. تواصل معنا عبر واتساب للاشتراك.");
    }

    return uploadMealImage(image);
}

export async function deleteMealAction(mealId: string | number) {
    return await serverFetch(`/meals/${mealId}`, {
        method: "DELETE"
    });
}


export async function updateMealAvailabilityAction(
    mealId: string,
    isAvailable: boolean
) {
    return await updateMealAvailability(mealId, isAvailable);
}

export async function updateMealAction(
    mealId: string,
    data: UpdateMealPayload
) {
    return await updateMeal(mealId, data);
}
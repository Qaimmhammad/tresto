"use server";
import { CreateMealPayload, getRestaurantMeals, updateMeal , UpdateMealPayload, updateMealAvailability } from "@/api/meals/meals";
import { createMeal } from "@/api/meals/meals";
import serverFetch from "@/api/server-client";
import { uploadMealImage } from "@/helpers/upload-image";
import { getCurrentUser } from "@/app/api/auth/user";
import Meal from "@/models/meal-model";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

const MEAL_FIELDS = {
    name: "اسم الوجبة (3 إلى 100 حرف)",
    price: "سعر الوجبة",
    description: "وصف الوجبة",
    category_id: "فئة الوجبة",
    image_url: "صورة الوجبة",
    "options.*.name": "اسم الإضافة",
    "options.*.price": "سعر الإضافة",
};
const MEAL_NOT_FOUND = "هذه الوجبة لم تعد موجودة. حدّث الصفحة.";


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
): Promise<ActionResult> {
    return runAction(async () => {
        await createMeal(data);
        return null;
    }, { fields: MEAL_FIELDS });
}

export async function uploadMealImageAction(
    image: File
): Promise<ActionResult<string>> {
    // Uploads go straight to object storage (not through Laravel), so check here that the caller is
    // a signed-in restaurant user whose plan allows editing, before anything is stored.
    const currentUser = await getCurrentUser();

    if (!currentUser?.restaurant) {
        return { success: false, message: "انتهت الجلسة. يرجى تسجيل الدخول مجدداً." };
    }

    if (!currentUser.restaurant.plan_features.allows_management) {
        return { success: false, message: "الباقة المجانية للعرض فقط. تواصل معنا عبر واتساب للاشتراك." };
    }

    try {
        return { success: true, data: await uploadMealImage(image) };
    } catch (error) {
        console.error("Meal image upload failed:", error);
        return { success: false, message: "تعذر رفع صورة الوجبة. حاول مرة أخرى أو اختر صورة أخرى." };
    }
}

export async function deleteMealAction(mealId: string | number): Promise<ActionResult> {
    return runAction(async () => {
        await serverFetch(`/meals/${mealId}`, { method: "DELETE" });
        return null;
    }, { notFound: MEAL_NOT_FOUND });
}

export async function updateMealAvailabilityAction(
    mealId: string,
    isAvailable: boolean
): Promise<ActionResult> {
    return runAction(async () => {
        await updateMealAvailability(mealId, isAvailable);
        return null;
    }, { notFound: MEAL_NOT_FOUND });
}

export async function updateMealAction(
    mealId: string,
    data: UpdateMealPayload
): Promise<ActionResult> {
    return runAction(async () => {
        await updateMeal(mealId, data);
        return null;
    }, { fields: MEAL_FIELDS, notFound: MEAL_NOT_FOUND });
}

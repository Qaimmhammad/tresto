import serverFetch from "../server-client"
import MealModel, { MealOption } from "@/models/meal-model"

export type CreateMealPayload = {
  categoryId: string
  name: string
  description?: string
  price: number
  isAvailable?: boolean
  imageUrl: string | null
  options?: {
    name: string;
    price: string;
  }[] | null
}


export type UpdateMealPayload = {
  categoryId?: string;
  name?: string;
  description?: string | null;
  price?: number;
  isAvailable?: boolean;
  imageUrl?: string;
  removeImage?: boolean;
  options?: MealOption[];
};

export type ApiMeal = {
  id: string
  restaurant_id: string
  category_id: string
  name: string
  description: string | null
  price: number
  image_url: string
  is_available: boolean
  options: MealOption[] | null
}

export async function getRestaurantMeals(): Promise<{ data: ApiMeal[] }> {
  return serverFetch<{ data: ApiMeal[] }>(`/meals/all`);
}

export async function createMeal(data: CreateMealPayload): Promise<MealModel> {
  return serverFetch<MealModel>("/meals", {
    method: "POST",
    body: JSON.stringify({
      category_id: data.categoryId,
      name: data.name,
      description: data.description,
      price: data.price,
      is_available: data.isAvailable,
      image_url: data.imageUrl,
      options: data.options
    }),
  })
}

export async function getMeal(
    mealId: string | number
): Promise<MealModel> {
    const response = await serverFetch<{
        data: {
            id: string;
            restaurant_id: string;
            category_id: string;
            name: string;
            description: string | null;
            price: number;
            image_url: string;
            is_available: boolean;
            options: MealOption[] | null | [];
            discounted_price?: number;
            active_discount?: {
                type: "percentage" | "fixed";
                value: number;
                max_discount_amount: number | null;
            } | null;
        };
    }>(`/meals/${mealId}`);

    const meal = response.data;

    return {
        id: meal.id,
        restaurantId: meal.restaurant_id,
        categoryId: meal.category_id,
        name: meal.name,
        description: meal.description,
        price: Number(meal.price),
        imageUrl: meal.image_url,
        isAvailable: meal.is_available,
        options: meal.options ?? [],
        discountedPrice: meal.discounted_price !== undefined
            ? Number(meal.discounted_price)
            : undefined,
        activeDiscount: meal.active_discount
            ? {
                type: meal.active_discount.type,
                value: Number(meal.active_discount.value),
                maxDiscountAmount: meal.active_discount.max_discount_amount === null
                    ? null
                    : Number(meal.active_discount.max_discount_amount),
            }
            : null,
    };
}


/** Turns a meal on or off for ordering. Sends only the flag, so nothing else on the meal changes. */
export async function updateMealAvailability(
  mealId: string,
  isAvailable: boolean
): Promise<void> {
  await serverFetch(`/meals/${mealId}/availability`, {
    method: "PATCH",
    body: JSON.stringify({ is_available: isAvailable }),
  });
}

export async function updateMeal(
  mealId: string,
  data: UpdateMealPayload
): Promise<void> {
  await serverFetch(`/meals/${mealId}`, {
    method: "PUT",
    body: JSON.stringify({
      ...(data.categoryId !== undefined && {
        category_id: data.categoryId,
      }),
      ...(data.name !== undefined && {
        name: data.name,
      }),
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.price !== undefined && {
        price: data.price,
      }),
      ...(data.isAvailable !== undefined && {
        is_available: data.isAvailable,
      }),
      ...(data.imageUrl !== undefined && {
        image_url: data.imageUrl,
      }),
      ...(data.removeImage === true && {
        remove_image: true,
      }),
      ...(data.options !== undefined && {
        options: data.options.map((option) => ({
          name: option.name,
          price: Number(option.price),
        })),
      }),
    }),
  });
}


export async function deleteMeal(
  mealId: string
): Promise<{ message: string }> {
  return serverFetch<{ message: string }>(`/api/meals/${mealId}`, {
    method: "DELETE",
  })
}

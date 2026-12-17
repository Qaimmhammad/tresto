"use server";

import { revalidatePath } from "next/cache";
import serverFetch from "../../../api/server-client";
import CategoryModel from "@/models/category-model";
import { getCategories } from "@/api/categories/categories";
import { createCategory } from "@/api/categories/categories";
import { CreateCategoryPayload } from "@/api/categories/categories";
import { deleteCategory, reorderCategories, updateCategory } from "@/api/categories/categories";
import { getCurrentUser } from "@/app/api/auth/user";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

export async function getCategoriesAction(): Promise<CategoryModel[]> {
  return getCategories();
}

export async function createCategoryAction(
  data: CreateCategoryPayload,
): Promise<ActionResult<CategoryModel>> {
  return runAction(() => createCategory(data), {
    fields: { name: "اسم الفئة (3 إلى 20 حرفاً)" },
    // The API reports every create failure, including an invalid name, as this 500.
    messages: { "Failed to create category.": "تعذر إنشاء الفئة. تأكد أن الاسم بين 3 و 20 حرفاً ثم حاول مرة أخرى." },
  });
}

export async function deleteCategoryAction(
  categoryId: string
): Promise<ActionResult> {
  return runAction(async () => {
    await deleteCategory(categoryId);
    return null;
  }, {
    notFound: "هذه الفئة لم تعد موجودة. حدّث الصفحة.",
    messages: { "Failed to delete category.": "تعذر حذف الفئة. حاول مرة أخرى بعد قليل." },
  });
}

/** Whether the signed-in user is the restaurant's admin (only they can change the category order). */
export async function isRestaurantAdminAction(): Promise<boolean> {
  const current = await getCurrentUser();
  return current?.user.role === "admin";
}

export async function updateCategoryNameAction(
  categoryId: string,
  name: string,
): Promise<ActionResult<CategoryModel>> {
  return runAction(() => updateCategory(categoryId, { name }), {
    fields: { name: "اسم الفئة (3 إلى 20 حرفاً)" },
    notFound: "هذه الفئة لم تعد موجودة. حدّث الصفحة.",
    messages: { "Failed to update category.": "تعذر حفظ الفئة. تأكد أن الاسم بين 3 و 20 حرفاً ثم حاول مرة أخرى." },
  });
}

/** Saves the order of all categories (ids from first to last) and returns them in that order. */
export async function reorderCategoriesAction(
  ids: string[],
): Promise<ActionResult<CategoryModel[]>> {
  if (!(await isRestaurantAdminAction())) {
    return { success: false, message: "ترتيب الفئات متاح لمدير المطعم فقط." };
  }

  return runAction(() => reorderCategories(ids), {
    fields: { ids: "ترتيب الفئات", "ids.*": "إحدى الفئات" },
    messages: {
      "The order must list every category of the restaurant exactly once.":
        "تغيّرت الفئات منذ فتح الصفحة. حدّث الصفحة ثم أعد ترتيبها.",
    },
  });
}

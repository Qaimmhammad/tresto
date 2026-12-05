"use server";

import { revalidatePath } from "next/cache";
import serverFetch from "../../../api/server-client";
import CategoryModel from "@/models/category-model";
import { getCategories } from "@/api/categories/categories";
import { createCategory } from "@/api/categories/categories";
import { CreateCategoryPayload } from "@/api/categories/categories";
import { deleteCategory } from "@/api/categories/categories";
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
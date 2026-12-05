"use server";

import { uploadLogoHelper } from "@/helpers/upload-image";
import type { ActionResult } from "@/helpers/action-result";

export default async function uploadLogo(
  image: File
): Promise<ActionResult<string>> {
  try {
    return { success: true, data: await uploadLogoHelper(image) };
  } catch (error) {
    console.error("Logo upload failed:", error);
    return { success: false, message: "تعذر رفع الشعار. حاول مرة أخرى أو اختر صورة أخرى." };
  }
}

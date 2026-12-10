"use server";

import { revalidatePath } from "next/cache";
import serverFetch from "@/api/server-client";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";
import { uploadCoverImage, uploadLogoHelper } from "@/helpers/upload-image";
import type { BusinessType } from "@/models/business-type";

export type AppearanceData = {
    restaurant: { id: string; name: string; slug: string; business_type: BusinessType };
    settings: {
        title: string;
        subtitle: string | null;
        logo_url: string;
        primary_color: string;
        secondary_color: string | null;
        hero_image_url: string | null;
    } | null;
};

export type AppearanceInput = {
    name: string;
    business_type: BusinessType;
    title: string;
    subtitle: string | null;
    logo_url: string | null;
    hero_image_url: string | null;
    primary_color: string;
    secondary_color: string | null;
};

const APPEARANCE_FIELDS = {
    name: "اسم المطعم",
    business_type: "نوع النشاط",
    title: "العنوان الرئيسي",
    subtitle: "العنوان الفرعي",
    primary_color: "اللون الأساسي",
    secondary_color: "اللون الثانوي",
    logo_url: "الشعار",
    hero_image_url: "صورة الغلاف",
};

export async function getAppearanceAction(): Promise<AppearanceData> {
    return serverFetch<AppearanceData>("/restaurant/appearance");
}

export async function updateAppearanceAction(input: AppearanceInput): Promise<ActionResult<AppearanceData>> {
    const result = await runAction(
        () => serverFetch<AppearanceData>("/restaurant/appearance", {
            method: "PUT",
            body: JSON.stringify(input),
        }),
        { fields: APPEARANCE_FIELDS },
    );

    if (result.success) {
        // The sidebar and page header show the restaurant name.
        revalidatePath("/", "layout");
    }

    return result;
}

export async function uploadAppearanceImageAction(
    image: File,
    kind: "logo" | "cover",
): Promise<ActionResult<string>> {
    try {
        const url = kind === "logo" ? await uploadLogoHelper(image) : await uploadCoverImage(image);
        return { success: true, data: url };
    } catch (error) {
        console.error("Appearance image upload failed:", error);
        return {
            success: false,
            message: kind === "logo"
                ? "تعذر رفع الشعار. حاول مرة أخرى أو اختر صورة أخرى."
                : "تعذر رفع صورة الغلاف. حاول مرة أخرى أو اختر صورة أخرى.",
        };
    }
}

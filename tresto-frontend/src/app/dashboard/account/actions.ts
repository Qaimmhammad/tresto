"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import serverFetch from "@/api/server-client";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

export type AccountInput = {
    name?: string;
    user_name?: string;
    email?: string | null;
    phone?: string | null;
    current_password?: string;
    password?: string;
    password_confirmation?: string;
};

export type AccountUser = { id: string; name: string; user_name: string; email: string | null; phone: string | null };

const ACCOUNT_FIELDS = {
    name: "الاسم",
    user_name: "اسم المستخدم",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف (مثال: 07701234567)",
    password: "كلمة المرور الجديدة",
};

export async function updateAccountAction(input: AccountInput): Promise<ActionResult<AccountUser>> {
    const result = await runAction(
        async () => (await serverFetch<{ user: AccountUser }>("/account", {
            method: "PUT",
            body: JSON.stringify(input),
        })).user,
        { fields: ACCOUNT_FIELDS },
    );

    if (!result.success) {
        // The API's own message for a wrong current password is in English; say it plainly.
        if (result.errors?.current_password) {
            return { ...result, message: "كلمة المرور الحالية غير صحيحة." };
        }
        if (result.errors?.password?.some((message) => message.includes("confirmation"))) {
            return { ...result, message: "تأكيد كلمة المرور لا يطابق كلمة المرور الجديدة." };
        }
        return result;
    }

    // The sidebar shows the user's name.
    revalidatePath("/", "layout");

    return result;
}

export async function logoutAction(): Promise<void> {
    try {
        await serverFetch("/logout", { method: "POST" });
    } catch (error) {
        // The token may already be invalid; the cookie is removed either way.
        console.error("Logout request failed:", error);
    }

    (await cookies()).delete("access_token");
    redirect("/login");
}

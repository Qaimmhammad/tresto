"use server";

import serverFetch, { ApiError } from "@/api/server-client";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

/** Asks the API to email a reset link. It answers the same whether or not the email exists. */
export async function requestPasswordResetAction(email: string): Promise<ActionResult<null>> {
    const result = await runAction(
        async () => {
            await serverFetch("/password/forgot", { method: "POST", body: JSON.stringify({ email }) });
            return null;
        },
        { fields: { email: "البريد الإلكتروني" } },
    );

    if (!result.success && result.message.includes("Too Many")) {
        return { ...result, message: "طلبات كثيرة خلال وقت قصير. انتظر دقيقة ثم حاول مرة أخرى." };
    }

    return result;
}

export async function resetPasswordAction(input: {
    email: string;
    token: string;
    password: string;
    password_confirmation: string;
}): Promise<ActionResult<null>> {
    try {
        await serverFetch("/password/reset", { method: "POST", body: JSON.stringify(input) });
        return { success: true, data: null };
    } catch (error) {
        const code = error instanceof ApiError ? (error.data as { code?: string } | null)?.code : null;

        if (code === "invalid_reset_token") {
            return {
                success: false,
                message: "رابط إعادة التعيين غير صالح أو انتهت صلاحيته (صالح لمدة ساعة). اطلب رابطاً جديداً.",
            };
        }

        return runAction(async () => { throw error; }, {
            fields: { password: "كلمة المرور الجديدة (8 أحرف على الأقل)" },
        });
    }
}

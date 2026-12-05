import "server-only";

import { ApiError, getPlanErrorMessage } from "@/api/server-client";
import type { ActionResult } from "./action-result";

export type ErrorMessageOptions = {
    /** Arabic names of the request fields, e.g. { name: "اسم الفرع" }. Array fields use "*": "options.*.name". */
    fields?: Record<string, string>;
    /** Arabic text for specific English messages the API returns. */
    messages?: Record<string, string>;
    /** Shown for 404. */
    notFound?: string;
    /** Shown for errors that are not API errors (e.g. an image upload that failed). */
    fallback?: string;
};

const GENERIC_ERROR = "حدث خطأ غير متوقع. حاول مرة أخرى.";

/** "options.2.name" → "options.*.name", so array fields find their label. */
function normalizeField(field: string): string {
    return field.replace(/\.\d+(?=\.|$)/g, ".*");
}

function validationMessage(
    data: unknown,
    fields: Record<string, string>,
): string {
    const errors = (data as { errors?: Record<string, string[]> } | null)?.errors ?? {};
    const labels: string[] = [];

    for (const [field, fieldMessages] of Object.entries(errors)) {
        const label = fields[field] ?? fields[normalizeField(field)];

        if (!label) {
            continue;
        }

        if (fieldMessages.some((message) => message.includes("already been taken"))) {
            return `${label} مستخدم مسبقاً، يرجى اختيار غيره.`;
        }

        if (!labels.includes(label)) {
            labels.push(label);
        }
    }

    if (labels.length > 0) {
        return `يرجى التحقق من: ${labels.join("، ")}.`;
    }

    return "بعض البيانات المدخلة غير صحيحة. يرجى مراجعتها والمحاولة مرة أخرى.";
}

/** Turns any error from an API call into a clear Arabic message for the user. */
export function apiErrorMessage(error: unknown, options: ErrorMessageOptions = {}): string {
    if (!(error instanceof ApiError)) {
        // fetch() itself failed: the API server could not be reached.
        if (error instanceof TypeError) {
            return "تعذر الاتصال بالخادم. حاول مرة أخرى بعد قليل.";
        }

        return options.fallback ?? GENERIC_ERROR;
    }

    const planMessage = getPlanErrorMessage(error.data);

    if (planMessage) {
        return planMessage;
    }

    const apiMessage = (error.data as { message?: unknown } | null)?.message;

    if (typeof apiMessage === "string" && options.messages?.[apiMessage]) {
        return options.messages[apiMessage];
    }

    switch (error.status) {
        case 401:
            return "انتهت الجلسة. يرجى تسجيل الدخول مجدداً.";
        case 403:
            return "ليست لديك صلاحية لتنفيذ هذا الإجراء.";
        case 404:
            return options.notFound ?? "العنصر المطلوب غير موجود. حدّث الصفحة وحاول مرة أخرى.";
        case 413:
            return "حجم الملف كبير جداً. اختر ملفاً أصغر.";
        case 422:
            return validationMessage(error.data, options.fields ?? {});
        case 429:
            return "محاولات كثيرة. يرجى الانتظار قليلاً ثم المحاولة مجدداً.";
    }

    if (error.status >= 500) {
        return "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.";
    }

    return options.fallback ?? GENERIC_ERROR;
}

/** Runs an API call inside a server action and returns its result or an Arabic error. */
export async function runAction<T>(
    action: () => Promise<T>,
    options: ErrorMessageOptions = {},
): Promise<ActionResult<T>> {
    try {
        return { success: true, data: await action() };
    } catch (error) {
        console.error("Server action failed:", error);

        const errors = error instanceof ApiError && error.status === 422
            ? (error.data as { errors?: Record<string, string[]> } | null)?.errors
            : undefined;

        return { success: false, message: apiErrorMessage(error, options), errors };
    }
}

/**
 * Result of a server action that can fail. Errors are returned as values, not thrown:
 * in production Next.js replaces thrown messages with a generic one, so the user
 * would only see a meaningless error.
 */
export type ActionResult<T = null> =
    | { success: true; data: T }
    | { success: false; message: string; errors?: Record<string, string[]> };

/** Shown when the server action itself could not be reached (no internet, server down, file too big). */
export const CONNECTION_ERROR_MESSAGE =
    "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.";

type ConnectionFailure = { success: false; message: string; errors?: undefined; field?: undefined };

/**
 * Calls a server action from the browser. If the call itself fails (no internet, server
 * restarting, upload too large) it returns a failure with a clear message instead of
 * throwing, so the page shows the message and does not stay stuck on "loading".
 */
export async function callAction<T extends { success: boolean }>(
    action: () => Promise<T>,
): Promise<T | ConnectionFailure> {
    try {
        return await action();
    } catch (error) {
        console.error("Server action call failed:", error);
        return { success: false, message: CONNECTION_ERROR_MESSAGE };
    }
}

import "server-only";

import { cookies } from "next/headers";
import { BASE_API_URL } from "../../../constants";
import { ApiError } from "../server-client";

/**
 * Platform-admin session cookie. Kept separate from the restaurant `access_token`
 * and scoped to /platform-admin so the two kinds of session never mix.
 */
export const PLATFORM_TOKEN_COOKIE = "platform_access_token";
export const PLATFORM_COOKIE_PATH = "/platform-admin";

/**
 * Like serverFetch, but authenticates with the platform-admin token only.
 */
export default async function platformFetch<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const cookieStore = await cookies();
    const token = cookieStore.get(PLATFORM_TOKEN_COOKIE)?.value;

    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");

    if (options.body) {
        headers.set("Content-Type", "application/json");
    }

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${BASE_API_URL}/platform-admin${endpoint}`, {
        ...options,
        headers,
        cache: "no-store",
    });

    if (!response.ok) {
        const text = await response.text();
        let data: unknown;

        try {
            data = JSON.parse(text);
        } catch {
            data = { message: text };
        }

        const message =
            typeof data === "object" && data !== null && "message" in data && typeof data.message === "string"
                ? data.message
                : "API request failed";

        throw new ApiError(message, response.status, data);
    }

    return response.json() as Promise<T>;
}

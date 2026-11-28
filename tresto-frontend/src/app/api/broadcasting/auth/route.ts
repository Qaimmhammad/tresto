import { cookies } from "next/headers";
import { BASE_API_URL } from "../../../../../constants";

/**
 * Private-channel authorization for Echo/Reverb.
 *
 * The login token lives in the `access_token` cookie and is only read on the server, so the
 * browser can't call Laravel's /api/broadcasting/auth itself. This forwards Pusher's
 * `socket_id` + `channel_name` form body with the Bearer token and returns Laravel's answer.
 */
export async function POST(request: Request) {
    const token = (await cookies()).get("access_token")?.value;

    if (!token) {
        return Response.json({ message: "Unauthenticated." }, { status: 401 });
    }

    const response = await fetch(`${BASE_API_URL}/broadcasting/auth`, {
        method: "POST",
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "Content-Type":
                request.headers.get("content-type") ??
                "application/x-www-form-urlencoded",
        },
        body: await request.text(),
        cache: "no-store",
    });

    return new Response(await response.text(), {
        status: response.status,
        headers: {
            "Content-Type":
                response.headers.get("content-type") ?? "application/json",
        },
    });
}

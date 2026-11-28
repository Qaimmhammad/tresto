import Echo from "laravel-echo";
import Pusher from "pusher-js";

declare global {
    interface Window {
        Pusher: typeof Pusher;
    }
}

if (typeof window !== "undefined") {
    window.Pusher = Pusher;
}

// Local dev: http + localhost:8080 (Reverb directly).
// Production: https + the public domain on 443 (nginx proxies /app/ to Reverb).
const reverbScheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http";
const reverbPort = Number(
    process.env.NEXT_PUBLIC_REVERB_PORT ?? (reverbScheme === "https" ? 443 : 8080)
);

export const echo =
    typeof window !== "undefined"
        ? new Echo({
              broadcaster: "reverb",

              key: process.env.NEXT_PUBLIC_REVERB_APP_KEY!,

              wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "localhost",
              wsPort: reverbPort,
              wssPort: reverbPort,

              forceTLS: reverbScheme === "https",
              enabledTransports: ["ws", "wss"],

              // Private channels are authorized through the Next.js proxy
              // (src/app/api/broadcasting/auth/route.ts), which adds the Bearer token.
              authEndpoint: "/api/broadcasting/auth",
          })
        : null;

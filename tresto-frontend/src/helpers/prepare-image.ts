import imageCompression from "browser-image-compression";
import { IMAGE_TOO_LARGE_MESSAGE, MAX_UPLOAD_BYTES } from "@/helpers/action-result";

/** Formats the image pickers offer; use as the file input's `accept` attribute. */
export const IMAGE_INPUT_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const ACCEPTED_IMAGE_TYPES = IMAGE_INPUT_ACCEPT.split(",");

export const INVALID_IMAGE_MESSAGE = "يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP أو GIF.";
export const UNREADABLE_IMAGE_MESSAGE = "تعذر قراءة هذه الصورة. جرّب صورة أخرى.";

/**
 * Runs in the browser when the user picks an image. Only real JPG/PNG/WEBP/GIF images are
 * accepted: anything else, or a file the browser cannot decode as an image, is rejected.
 * Accepted images are compressed to WEBP (≤ 1200 px, ~1 MB) so ordinary phone photos fit
 * well under the server action's 5 MB limit.
 */
export async function prepareImageForUpload(
    original: File,
): Promise<{ file: File } | { error: string }> {
    if (!ACCEPTED_IMAGE_TYPES.includes(original.type)) {
        return { error: INVALID_IMAGE_MESSAGE };
    }

    let file: File;

    try {
        file = await imageCompression(original, {
            maxSizeMB: 1,
            maxWidthOrHeight: 1200,
            useWebWorker: false,
            fileType: "image/webp",
        });
    } catch (error) {
        // The browser could not decode it, so it is not a usable image (e.g. a renamed PDF).
        console.warn("Image could not be read:", error);
        return { error: UNREADABLE_IMAGE_MESSAGE };
    }

    if (file.size > MAX_UPLOAD_BYTES) {
        return { error: IMAGE_TOO_LARGE_MESSAGE };
    }

    return { file };
}

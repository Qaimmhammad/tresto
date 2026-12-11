import "server-only";
import blz from "@/backblaze";
import {
    PutObjectCommand,
    type PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import { MAX_UPLOAD_BYTES } from "@/helpers/action-result";

/**
 * Detects the image format from the file's first bytes. The browser-declared type and name
 * can be anything, so they are not trusted: a PDF renamed to .png is rejected here.
 */
function detectImageType(bytes: Buffer): { contentType: string; extension: string } | null {
    if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
        return { contentType: "image/jpeg", extension: "jpg" };
    }
    if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return { contentType: "image/png", extension: "png" };
    }
    if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
        return { contentType: "image/webp", extension: "webp" };
    }
    if (["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) {
        return { contentType: "image/gif", extension: "gif" };
    }
    return null;
}

/** Uploads an image to the bucket under `folder/` with a random name and returns its public URL. */
async function uploadToBucket(file: File, folder: string): Promise<string> {
    if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error(`Image too large: ${file.size} bytes`);
    }

    const body = Buffer.from(await file.arrayBuffer());
    const type = detectImageType(body);

    if (!type) {
        throw new Error(`Not a supported image (declared type: ${file.type || "none"})`);
    }

    const key = `${folder}/${crypto.randomUUID()}.${type.extension}`;

    const commandInput: PutObjectCommandInput = {
        Bucket: process.env.BACKBLAZE_BUCKET_NAME,
        Key: key,
        Body: body,
        ContentType: type.contentType,
    };

    await blz.send(new PutObjectCommand(commandInput));

    return `https://s3.ca-east-006.backblazeb2.com/tresto/${key}`;
}

export async function uploadLogoHelper(logo: File): Promise<string> {
    return uploadToBucket(logo, "logo");
}

export async function uploadMealImage(image: File): Promise<string> {
    return uploadToBucket(image, "images");
}

/** The restaurant's cover image shown at the top of its public menu. */
export async function uploadCoverImage(image: File): Promise<string> {
    return uploadToBucket(image, "covers");
}

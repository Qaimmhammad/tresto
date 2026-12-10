import "server-only";
import blz from "@/backblaze";
import {
    PutObjectCommand,
    type PutObjectCommandInput,
} from "@aws-sdk/client-s3";

/** Uploads an image to the bucket under `folder/` with a random name and returns its public URL. */
async function uploadToBucket(file: File, folder: string): Promise<string> {
    const extension = file.name.split(".").pop();
    const key = `${folder}/${crypto.randomUUID()}.${extension}`;

    const commandInput: PutObjectCommandInput = {
        Bucket: process.env.BACKBLAZE_BUCKET_NAME,
        Key: key,
        Body: Buffer.from(await file.arrayBuffer()),
        ContentType: file.type,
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

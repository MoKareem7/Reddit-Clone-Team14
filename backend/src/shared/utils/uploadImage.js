import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";

import { AppError } from "./AppError.js";


const ALLOWED_FORMATS = ["jpg", "png", "webp"];
const IMAGE_FOLDERS = new Set(["posts", "avatars", "community-icons", "community-banners"]);


export async function uploadImageToCloudinary(file, kind = "posts") {

    if (!IMAGE_FOLDERS.has(kind)) {
        throw new AppError(400, "Invalid image category");
    }

    if (!file || !file.buffer?.length) {
        throw new AppError(400, "Please select an image");
    }

    // Validate the actual file format
    let fileType;

    try {
        fileType = await fileTypeFromBuffer(file.buffer);
    } catch {
        throw new AppError(400, "Invalid image file");
    }

    if (!fileType || !ALLOWED_FORMATS.includes(fileType.ext)) {
        throw new AppError(
            400,
            "Only JPG, PNG and WEBP images are allowed"
        );
    }


    // Validate Cloudinary configuration
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
        throw new AppError(
            503,
            "Image uploading is not configured"
        );
    }


    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true
    });


    // Upload the image to Cloudinary
    let result;

    try {

        result = await new Promise((resolve, reject) => {

            const stream = cloudinary.uploader.upload_stream(
                {
                    resource_type: "image",
                    folder: `reddit-clone/${kind}`,
                    allowed_formats: ALLOWED_FORMATS,
                    timeout: 20000
                },
                (error, result) => {

                    if (error) {
                        reject(error);
                    } else {
                        resolve(result);
                    }
                }
            );

            stream.on("error", reject);

            stream.end(file.buffer);
        });

    } catch (error) {

        console.error(
            "Cloudinary upload failed:",
            error.http_code || error.message
        );

        throw new AppError(
            503,
            "Unable to upload image. Please try again"
        );
    }


    if (!result?.secure_url) {
        throw new AppError(503, "Image upload failed");
    }


    return {
        imageUrl: result.secure_url
    };
}
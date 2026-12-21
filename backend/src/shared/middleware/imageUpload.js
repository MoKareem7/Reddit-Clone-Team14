import multer from "multer";

import { AppError } from "../utils/AppError.js";

import {
    uploadImageToCloudinary
} from "../utils/uploadImage.js";

const uploadRequests = new Map();

let windowStart = Date.now();
let totalUploads = 0;


export function imageRateLimiter(req, res, next) {

    const now = Date.now();

    if (now - windowStart >= 60000) {
        uploadRequests.clear();
        totalUploads = 0;
        windowStart = now;
    }

    const userId = String(req.user._id);
    const count = uploadRequests.get(userId) || 0;

    if (count >= 5 || totalUploads >= 30) {

        res.setHeader(
            "Retry-After",
            Math.ceil((60000 - (now - windowStart)) / 1000)
        );

        throw new AppError(
            429,
            "Image upload limit reached"
        );
    }

    uploadRequests.set(userId, count + 1);
    totalUploads++;

    next();
}

const upload = multer({

    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 2
    }
});


// Receive the image
export function receiveImage(req, res, next) {

    upload.single("image")(req, res, (error) => {

        if (error) {

            if (error.code === "LIMIT_FILE_SIZE") {

                return next(
                    new AppError(
                        400,
                        "Image size cannot exceed 5 MB"
                    )
                );
            }

            return next(
                new AppError(400, "Invalid image upload")
            );
        }

        next();
    });
}


// Upload the image
export async function uploadImage(req, res) {

    const result = await uploadImageToCloudinary(req.file, req.params.kind);

    res.status(201).json(result);
}
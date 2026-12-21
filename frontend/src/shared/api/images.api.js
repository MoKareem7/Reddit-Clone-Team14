import { api } from "./client.js";

// Existing images and removed images are already URLs or empty strings.
export async function resolveImageUrl(value, kind) {
    if (typeof value === "string") return value;

    const formData = new FormData();
    formData.append("image", value);
    const { imageUrl } = await api.post(`/images/${kind}`, formData);
    return imageUrl;
}

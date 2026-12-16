import { apiClient } from "../../../shared/api/apiClient.js";


// Create a new post
export async function createPost(postData) {

    const data = await apiClient("/posts", {
        method: "POST",
        body: postData
    });

    return data.post;
}


// Retrieve a single post
export async function getPostById(
    postId,
    { signal } = {}
) {

    const data = await apiClient(
        `/posts/${encodeURIComponent(postId)}`,
        { signal }
    );

    return data.post;
}


// Update an existing post
export async function updatePost(postId, postData) {

    const data = await apiClient(`/posts/${postId}`, {
        method: "PATCH",
        body: postData
    });

    return data.post;
}


// Delete or remove a post
export async function deletePost(postId) {

    await apiClient(`/posts/${postId}`, {
        method: "DELETE"
    });
}

// Upload a post image
export async function uploadImage(file) {

    const formData = new FormData();

    formData.append("image", file);

    const data = await apiClient("/posts/upload-image", {
        method: "POST",
        body: formData
    });

    return data.imageUrl;
}
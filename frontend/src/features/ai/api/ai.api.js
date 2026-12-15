import { apiClient } from "../../../shared/api/apiClient.js";


export async function summarizePost(postId) {

    const data = await apiClient(
        `/posts/${postId}/summarize`,
        {
            method: "POST"
        }
    );

    return data.summary;
}
import { apiClient } from "./apiClient.js";


// ==================== API SHORTCUTS ====================

export const api = {

    get: (path, options = {}) =>
        apiClient(path, {
            ...options,
            method: "GET"
        }),

    post: (path, body, options = {}) =>
        apiClient(path, {
            ...options,
            method: "POST",
            body
        }),

    patch: (path, body, options = {}) =>
        apiClient(path, {
            ...options,
            method: "PATCH",
            body
        }),

    delete: (path, options = {}) =>
        apiClient(path, {
            ...options,
            method: "DELETE"
        })
};
// ==================== SHARED API CONFIGURATION ====================

const BASE_URL =
    import.meta.env.VITE_API_URL || "/api";


// ==================== SHARED API CLIENT ====================

export async function apiClient(path, options = {}) {

    const {
        method = "GET",
        body,
        headers = {},
        ...rest
    } = options;


    const config = {
        ...rest,
        method,
        credentials: "include",
        headers: new Headers(headers)
    };


    // ==================== REQUEST BODY ====================

    if (body instanceof FormData) {

        config.headers.delete("Content-Type");
        config.body = body;

    } else if (body !== undefined) {

        config.headers.set(
            "Content-Type",
            "application/json"
        );

        config.body = JSON.stringify(body);
    }


    // ==================== SEND REQUEST ====================

    let response;

    try {

        response = await fetch(
            `${BASE_URL}${path}`,
            config
        );

    } catch (error) {

        if (error.name === "AbortError") {
            throw error;
        }

        throw new Error(
            "Can't reach the server. Is the backend running?",
            { cause: error }
        );
    }


    // ==================== EMPTY RESPONSE ====================

    if (response.status === 204) {
        return null;
    }


    // ==================== PARSE RESPONSE ====================

    let data;

    try {

        data = await response.json();

    } catch (error) {

        if (error.name === "AbortError") {
            throw error;
        }

        data = null;
    }


    // ==================== ERROR HANDLING ====================

    if (!response.ok) {

        const fallback =
            response.status >= 500 && !data?.error
                ? "The backend is unavailable. Check the server and database connection."
                : `Request failed (${response.status}). Please try again.`;

        const error = new Error(
            data?.error?.message || fallback
        );

        error.status = response.status;
        error.code = data?.error?.code;
        error.details = data?.error?.details || [];

        throw error;
    }


    // ==================== INVALID RESPONSE ====================

    if (data === null) {

        const error = new Error(
            "The server returned an unexpected response."
        );

        error.status = response.status;
        error.details = [];

        throw error;
    }


    return data;
}
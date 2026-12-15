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


    // Prepare request configuration
    const config = {
        ...rest,
        method,
        credentials: "include",
        headers: new Headers(headers)
    };


    // ==================== REQUEST BODY ====================

    if (body instanceof FormData) {

        // Let the browser generate the multipart boundary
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
            "Unable to connect to the server"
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

        const responseError = new Error(
            response.ok
                ? "Invalid response from the server"
                : "Request failed"
        );

        responseError.status = response.status;
        responseError.details = [];

        throw responseError;
    }


    // ==================== ERROR HANDLING ====================

    if (!response.ok) {

        const error = new Error(
            data?.error?.message || "Request failed"
        );

        error.status = response.status;
        error.code = data?.error?.code;
        error.details = data?.error?.details || [];

        throw error;
    }


    return data;
}
const BASE_URL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";


export async function apiClient(path, options = {}) {

    // 1. Extract request options
    const {
        method = "GET",
        body,
        headers = {},
        ...rest
    } = options;

    // 2. Prepare the request
    const config = {
        ...rest,
        method,
        credentials: "include",
        headers: {
            ...headers
        }
    };

    // 3. Add the body if provided
    if (body instanceof FormData) {

        config.body = body;

    } else if (body !== undefined) {

        config.headers["Content-Type"] = "application/json";

        config.body = JSON.stringify(body);
    }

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
    // 5. Handle responses without a body
    if (response.status === 204) {
        return null;
    }

    let data;

    try {
        data = await response.json();
    } catch (error) {

        if (error.name === "AbortError") {
            throw error;
        }

        const responseError = new Error(
            "Invalid response from the server"
        );

        responseError.status = response.status;

        throw responseError;
    }

    // 7. Handle unsuccessful requests
    if (!response.ok) {

        const error = new Error(
            data.error?.message || "Request failed"
        );

        error.status = response.status;
        error.code = data.error?.code;
        error.details = data.error?.details;

        throw error;
    }

    // 8. Return the response data
    return data;
}
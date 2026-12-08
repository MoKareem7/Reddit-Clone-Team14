// One place for every API call in the app.
//   import { api } from "../../shared/api/client";
//   const data = await api.get("/users/me");
//   await api.patch("/users/me", { bio: "Hello" });

const BASE_URL = "/api"; // vite.config.js forwards /api to the backend on port 5000

async function request(path, { method, body } = {}) {
  // 1. Send the request
  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method,
      credentials: "include", // send the login cookie
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined, // object → text
    });
  } catch {
    // fetch only throws when there's no answer at all (backend off, no internet)
    throw new Error("Can't reach the server. Is the backend running?");
  }

  // 2. Read the answer (204 and some errors have no body, so don't crash)
  const data = await res.json().catch(() => null);

  // 3. Error? The backend sends { error: { code, message, details } }
  if (!res.ok) {
    const err = data?.error;
    const error = new Error(err?.message || "Something went wrong");
    error.status = res.status;          // e.g. 401
    error.code = err?.code;             // e.g. "UNAUTHENTICATED", "CONFLICT"
    error.details = err?.details || []; // e.g. [{ field: "username", message: "That username is already taken" }]
    throw error;
  }

  // 4. Success → give back the data (null for 204 No Content, like logout)
  return data;
}

// Shortcuts so other files write api.get(...), api.post(...)
export const api = {
  get: (path) => request(path, { method: "GET" }),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  delete: (path) => request(path, { method: "DELETE" }),
};
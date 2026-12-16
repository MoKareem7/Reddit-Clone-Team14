import { api } from "../../shared/api/client.js";

export function search({ q, type = "communities", page = 1, limit = 10, signal }) {
  return api.get(`/search?${new URLSearchParams({ q, type, page, limit })}`, { signal });
}

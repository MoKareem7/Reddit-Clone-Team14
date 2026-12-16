import * as searchService from "./search.service.js";

export async function search(req, res) {
  const result = await searchService.search(req.query, req.user?._id);
  res.status(200).json(result);
}

import * as aiService from "./ai.service.js";

export async function summarizePost(req, res) {

    const result = await aiService.summarizePost(
        req.params.id
    );

    res.status(200).json(result);
}
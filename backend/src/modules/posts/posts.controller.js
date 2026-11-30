import * as postsService from "./posts.service.js";


// POST /api/posts
export async function createPost(req, res) {

    const post = await postsService.createPost(
        req.user._id,
        req.body
    );

    res.status(201).json({ post }); //201 ya3ny created
}


// GET /api/posts/:id
export async function getPostById(req, res) {

    const post = await postsService.getPostById(
        req.params.id,
        req.user?._id ?? null
    );

    res.status(200).json({ post });
}


// PATCH /api/posts/:id
export async function updatePost(req, res) {

    const post = await postsService.updatePost(
        req.params.id,
        req.user._id,
        req.body
    );

    res.status(200).json({ post });
}


// DELETE /api/posts/:id
export async function deletePost(req, res) {

    await postsService.deletePost(
        req.params.id,
        req.user._id
    );

    res.status(204).end(); //204 ya3ny no content
}
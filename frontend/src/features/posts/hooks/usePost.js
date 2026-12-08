import { useEffect, useState } from "react";

import { getPostById } from "../api/posts.api.js";


export function usePost(postId, viewerId = null) {

    const [result, setResult] = useState(null);


    useEffect(() => {

        let active = true;


        async function loadPost() {

            try {

                const post = await getPostById(postId);

                if (active) {

                    setResult({
                        postId,
                        viewerId,
                        post,
                        error: ""
                    });
                }

            } catch (error) {

                if (active) {

                    setResult({
                        postId,
                        viewerId,
                        post: null,
                        error: error.message
                    });
                }
            }
        }


        loadPost();


        return () => {

            active = false;
        };

    }, [postId, viewerId]);


    // A result from another post or viewer is outdated
    if (
        !result ||
        result.postId !== postId ||
        result.viewerId !== viewerId
    ) {

        return {
            post: null,
            loading: true,
            error: ""
        };
    }


    return {
        post: result.post,
        loading: false,
        error: result.error
    };
}
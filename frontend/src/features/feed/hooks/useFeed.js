
import { useState, useEffect } from "react";

export default function useFeed(fetchPage, limit = 10) {

    const [state, setState] = useState({
        request: {
            sort: "new",
            page: 1
        },
        posts: [],
        pagination: null,
        loading: true,
        error: null
    });

    const { request } = state;

    // Fetch posts whenever the request changes
    useEffect(() => {

        const controller = new AbortController();

        async function loadPosts() {

            try {

                const data = await fetchPage({
                    sort: request.sort,
                    page: request.page,
                    limit,
                    signal: controller.signal
                });

                if (controller.signal.aborted) {
                    return;
                }

                setState((previous) => {

                    // Ignore outdated responses
                    if (previous.request !== request) {
                        return previous;
                    }

                    const combinedPosts =
                        request.page === 1
                            ? data.posts
                            : [...previous.posts, ...data.posts];

                    // Prevent duplicate posts
                    const uniquePosts = [
                        ...new Map(
                            combinedPosts.map((post) => [
                                post.id,
                                post
                            ])
                        ).values()
                    ];

                    return {
                        ...previous,
                        posts: uniquePosts,
                        pagination: data.pagination,
                        loading: false,
                        error: null
                    };
                });

            } catch (err) {

                if (controller.signal.aborted) {
                    return;
                }

                setState((previous) => {

                    if (previous.request !== request) {
                        return previous;
                    }

                    return {
                        ...previous,
                        loading: false,
                        error: err.message
                    };
                });
            }
        }

        loadPosts();

        return () => controller.abort();

    }, [fetchPage, request, limit]);


    // Change sorting and reset the feed
    function changeSort(newSort) {

        setState((previous) => {

            if (previous.request.sort === newSort) {
                return previous;
            }

            return {
                request: {
                    sort: newSort,
                    page: 1
                },
                posts: [],
                pagination: null,
                loading: true,
                error: null
            };
        });
    }


    // Check whether more posts are available
    const hasMore = state.pagination !== null &&
        state.pagination.page < state.pagination.totalPages;


    // Request the next page
    function loadMore() {

        setState((previous) => {

            if (
                previous.loading ||
                previous.error ||
                !previous.pagination ||
                previous.pagination.page >=
                    previous.pagination.totalPages
            ) {
                return previous;
            }

            return {
                ...previous,
                request: {
                    sort: previous.request.sort,
                    page: previous.pagination.page + 1
                },
                loading: true,
                error: null
            };
        });
    }


    // Retry the failed request
    function retry() {

        setState((previous) => {

            if (previous.loading || !previous.error) {
                return previous;
            }

            return {
                ...previous,
                request: {
                    ...previous.request
                },
                loading: true,
                error: null
            };
        });
    }


    return {
        posts: state.posts,
        sort: request.sort,
        page: request.page,
        pagination: state.pagination,
        loading: state.loading,
        error: state.error,
        hasMore,
        changeSort,
        loadMore,
        retry
    };
}

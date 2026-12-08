// ==================== SHARED IMPORTS ====================

import MainLayout from "./shared/layout/MainLayout";
import { Routes, Route } from "react-router-dom";


// ==================== POST IMPORTS ====================

import CreatePostPage from "./features/posts/pages/CreatePostPage.jsx";
import EditPostPage from "./features/posts/pages/EditPostPage.jsx";
import SinglePostPage from "./features/posts/pages/SinglePostPage.jsx";


// ==================== FEED IMPORTS ====================

import HomeFeedPage from "./features/feed/pages/HomeFeedPage";


// ==================== SHARED APP ====================

function App() {

    const demoCommunities = [
        { id: "1", name: "programming" },
        { id: "2", name: "webdev" },
        { id: "3", name: "gaming" }
    ];

    return (
        <MainLayout
            communities={demoCommunities}
            rightSidebar={
                <div>
                    <h3>About Reddit</h3>
                    <p>
                        Discover communities and discussions.
                    </p>
                </div>
            }
        >

            <Routes>

                {/* ==================== FEED ROUTES ==================== */}

                <Route
                    path="/"
                    element={<HomeFeedPage />}
                />


                {/* ==================== POST ROUTES ==================== */}

                <Route
                    path="/posts/create"
                    element={<CreatePostPage />}
                />

                <Route
                    path="/posts/:id"
                    element={<SinglePostPage />}
                />

                <Route
                    path="/posts/:id/edit"
                    element={<EditPostPage />}
                />


                {/* ==================== SHARED FALLBACK ==================== */}

                <Route
                    path="*"
                    element={<h1>Page not found</h1>}
                />

            </Routes>

        </MainLayout>
    );
}

export default App;
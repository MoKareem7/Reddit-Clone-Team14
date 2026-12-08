import MainLayout from "./shared/layout/MainLayout";

import { Routes, Route } from "react-router-dom";

import CreatePostPage from "./features/posts/pages/CreatePostPage.jsx";
import EditPostPage from "./features/posts/pages/EditPostPage.jsx";
import SinglePostPage from "./features/posts/pages/SinglePostPage.jsx";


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
                    <p>Discover communities and discussions.</p>
                </div>
            }
        >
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

        </MainLayout>
    );
}

export default App;
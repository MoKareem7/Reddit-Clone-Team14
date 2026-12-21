// ==================== SHARED IMPORTS ====================

import { useEffect, useState } from "react";

import {
    Link,
    Route,
    Routes,
    useLocation,
    useNavigate,
    matchPath
} from "react-router-dom";

import MainLayout from "./shared/layout/MainLayout";


// ==================== TEAM 1 - AUTH IMPORTS ====================

import { useAuth } from "./features/auth/AuthContext";
import LoginModal from "./features/auth/LoginModal";
import RegisterModal from "./features/auth/RegisterModal";


// ==================== TEAM 1 - USER IMPORTS ====================

import ProfilePage from "./features/users/ProfilePage";


// ==================== TEAM 1 - COMMUNITY IMPORTS ====================

import CommunitiesPage from "./features/communities/CommunitiesPage";
import CommunityPage from "./features/communities/CommunityPage";
import CommunityFormModal from "./features/communities/CommunityFormModal";

import {
    getJoinedCommunities
} from "./features/communities/communitiesApi";
import PopularCommunities from "./features/communities/PopularCommunities";

// ==================== TEAM 1 - SEARCH IMPORTS ====================

import SearchResultsPage from "./features/search/SearchResultsPage";
import ChatPage from "./features/chat/ChatPage";

// ==================== TEAM 2 - POST IMPORTS ====================

import CreatePostPage from "./features/posts/pages/CreatePostPage.jsx";
import EditPostPage from "./features/posts/pages/EditPostPage.jsx";
import SinglePostPage from "./features/posts/pages/SinglePostPage.jsx";


// ==================== TEAM 2 - FEED IMPORTS ====================

import HomeFeedPage from "./features/feed/pages/HomeFeedPage";
import RelatedPosts from "./features/posts/components/RelatedPosts";

// ==================== SHARED APP ====================

function App() {

    // ==================== AUTHENTICATION ====================

    const {
        user,
        loading,
        authModal,
        openLogin
    } = useAuth();


    // ==================== SHARED STATE ====================

    const [joined, setJoined] = useState(null);
    const [revision, setRevision] = useState(0);

    const navigate = useNavigate();
    const location = useLocation();
    const singlePostMatch = matchPath(
        "/posts/:id",
        location.pathname
    );

    const isSinglePostPage =
        Boolean(singlePostMatch) &&
        !matchPath("/posts/create", location.pathname);
    const creating =
        location.pathname === "/communities/create";


    // ==================== JOINED COMMUNITIES ====================

    useEffect(() => {

        if (!user || loading) return;

        let active = true;

        getJoinedCommunities()
            .then(({ communities }) => {

                if (active) {
                    setJoined({
                        user,
                        communities
                    });
                }

            })
            .catch(error => {

                if (active) {
                    setJoined({
                        user,
                        communities: [],
                        error: error.message
                    });
                }

            });

        return () => {
            active = false;
        };

    }, [user, loading, revision]);


    // Refresh communities after joining, leaving or creating
    const refresh = () => {
        setRevision(previous => previous + 1);
    };


    const current =
        user && joined?.user === user
            ? joined
            : null;


    const joinedCommunities =
        current?.communities ?? [];


    const communitiesLoading =
        loading || Boolean(user && !current);


    const communitiesError =
        current?.error || "";


    const layoutProps = {
        communities: joinedCommunities,
        communityError: communitiesError
    };


    // ==================== APPLICATION ROUTES ====================

    return (

        <>

            <Routes>

                {/* ==================== USER ROUTES ==================== */}

                <Route
                    path="/user/:username"
                    element={
                        <ProfilePage
                            layoutProps={layoutProps}
                        />
                    }
                />


                {/* ==================== MAIN LAYOUT ==================== */}

                <Route
                    path="/*"
                    element={

                        <MainLayout
                            {...layoutProps}
                            showRightSidebarOnMobile={isSinglePostPage}
                            rightSidebar={

                                location.pathname === "/" ? (

                                    <PopularCommunities />

                                ) : isSinglePostPage ? (

                                    loading ? (

                                        <p>Checking session...</p>

                                    ) : (

                                        <RelatedPosts
                                            key={`${singlePostMatch.params.id}-${user?.id ?? user?._id ?? "guest"}`}
                                            postId={singlePostMatch.params.id}
                                            onMembershipChanged={refresh}
                                        />

                                    )

                                ) : null
                            }
                        >

                            <Routes>

                                {/* ==================== FEED ROUTES ==================== */}

                                <Route
                                    path="/"
                                    element={
                                        loading ? (
                                            <p>Checking session...</p>
                                        ) : (
                                            <HomeFeedPage
                                                key={user?.id ?? user?._id ?? "guest"}
                                            />
                                        )
                                    }
                                />


                                {/* ==================== POST ROUTES ==================== */}

                                <Route
                                    path="/posts/create"
                                    element={
                                        loading ? (
                                            <p>Checking session...</p>
                                        ) : (
                                            <CreatePostPage
                                                currentUser={user}
                                                communities={joinedCommunities}
                                                communitiesLoading={communitiesLoading}
                                                communitiesError={communitiesError}
                                            />
                                        )
                                    }
                                />

                                <Route
                                    path="/posts/:id"
                                    element={
                                        loading ? (
                                            <p>Checking session...</p>
                                        ) : (
                                            <SinglePostPage
                                                currentUser={user}
                                            />
                                        )
                                    }
                                />

                                <Route
                                    path="/posts/:id/edit"
                                    element={
                                        loading ? (
                                            <p>Checking session...</p>
                                        ) : (
                                            <EditPostPage
                                                currentUser={user}
                                            />
                                        )
                                    }
                                />


                                {/* ==================== COMMUNITY ROUTES ==================== */}

                                <Route
                                    path="/communities"
                                    element={
                                        <CommunitiesPage
                                            onMembershipChanged={refresh}
                                        />
                                    }
                                />

                                <Route
                                    path="/communities/create"
                                    element={

                                        <>

                                            <CommunitiesPage
                                                onMembershipChanged={refresh}
                                            />

                                            {loading ? (

                                                <p>Checking session...</p>

                                            ) : !user ? (

                                                <p className="community-login-prompt">
                                                    <button
                                                        type="button"
                                                        className="community-login-button"
                                                        onClick={openLogin}
                                                    >
                                                        Log in to create a community
                                                    </button>

                                                    <span>or</span>

                                                    <Link
                                                        className="community-cancel-link"
                                                        to="/communities"
                                                    >
                                                        Cancel
                                                    </Link>
                                                </p>

                                            ) : (

                                                <CommunityFormModal
                                                    onClose={() =>
                                                        navigate("/communities")
                                                    }

                                                    onSaved={community => {

                                                        refresh();

                                                        navigate(
                                                            "/communities/" +
                                                            community.id
                                                        );
                                                    }}
                                                />

                                            )}

                                        </>

                                    }
                                />

                                <Route
                                    path="/communities/:id"
                                    element={
                                        <CommunityPage
                                            onMembershipChanged={refresh}
                                        />
                                    }
                                />
                                {/* ==================== TEAM 1 - SEARCH ROUTES ==================== */}

                                <Route
                                    path="/search"
                                    element={<SearchResultsPage />}
                                />

                                <Route path="/chat/:userId?" element={<ChatPage />} />


                                {/* ==================== SHARED FALLBACK ==================== */}

                                <Route
                                    path="*"
                                    element={
                                        <p>
                                            This page is not available yet.
                                            {" "}
                                            <Link to="/">Home</Link>
                                        </p>
                                    }
                                />

                            </Routes>

                        </MainLayout>

                    }
                />

            </Routes>


            {/* ==================== AUTHENTICATION MODALS ==================== */}

            {(!creating || !user) && (

                authModal === "login" ? (

                    <LoginModal />

                ) : authModal === "register" ? (

                    <RegisterModal />

                ) : null

            )}

        </>

    );
}

export default App;

import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import MainLayout from "./shared/layout/MainLayout";
import { useAuth } from "./features/auth/AuthContext";
import LoginModal from "./features/auth/LoginModal";
import RegisterModal from "./features/auth/RegisterModal";
import ProfilePage from "./features/users/ProfilePage";
import CommunitiesPage from "./features/communities/CommunitiesPage";
import CommunityPage from "./features/communities/CommunityPage";
import CreateCommunityModal from "./features/communities/CreateCommunityModal";
import SearchResultsPage from "./features/search/SearchResultsPage";
import ChatPage from "./features/chat/ChatPage";
import { getJoinedCommunities } from "./features/communities/communitiesApi";

function App() {
  const { user, loading, authModal, openLogin } = useAuth();
  const [joined, setJoined] = useState(null);
  const [revision, setRevision] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const creating = location.pathname === "/communities/create";
  useEffect(() => {
    if (!user || loading) return;
    let active = true;
    getJoinedCommunities().then(({ communities }) => {
      if (active) setJoined({ user, communities });
    }).catch(error => {
      if (active) setJoined({ user, communities: [], error: error.message });
    });
    return () => { active = false; };
  }, [user, loading, revision]);
  const refresh = () => setRevision(n => n + 1);
  const current = user && joined?.user === user ? joined : null;
  const layoutProps = { communities: current?.communities ?? [], communityError: current?.error };
  return (
    <>
      <Routes>
        <Route path="/user/:username" element={<ProfilePage layoutProps={layoutProps} />} />
        <Route path="/*" element={<MainLayout {...layoutProps}>
          <Routes>
        <Route path="/" element={<section className="communities-page"><h1>Home</h1><p>The home feed is not connected yet. Explore communities in the meantime.</p><div><Link className="community-create-link" to="/communities">Browse communities</Link></div></section>} />
        <Route path="/communities" element={<CommunitiesPage onMembershipChanged={refresh} />} />
        <Route path="/communities/create" element={<><CommunitiesPage onMembershipChanged={refresh} />{loading ? <p>Checking session...</p> : !user ? <p><button onClick={openLogin}>Log in to create a community</button> or <Link to="/communities">cancel</Link>.</p> : <CreateCommunityModal onClose={() => navigate("/communities")} onCreated={community => { refresh(); navigate("/communities/" + community.id); }} />}</>} />
        <Route path="/communities/:id" element={<CommunityPage onMembershipChanged={refresh} />} />
        <Route path="/search" element={<SearchResultsPage />} />
        <Route path="/chat/:userId?" element={<ChatPage />} />
        <Route path="*" element={<p>This page is not available yet. <Link to="/">Home</Link></p>} />
          </Routes>
        </MainLayout>} />
      </Routes>
      {!creating || !user ? authModal === "login" ? <LoginModal /> : authModal === "register" ? <RegisterModal /> : null : null}
    </>
  );
}
export default App;

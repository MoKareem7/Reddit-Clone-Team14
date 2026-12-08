import { Routes, Route, Link } from "react-router-dom";
import MainLayout from "./shared/layout/MainLayout";
import { useAuth } from "./features/auth/AuthContext";
import LoginModal from "./features/auth/LoginModal";
import RegisterModal from "./features/auth/RegisterModal";
import ProfilePage from "./features/users/ProfilePage";

// Temporary until Member B loads the user's real communities
const demoCommunities = [
  { id: "1", name: "programming" },
  { id: "2", name: "webdev" },
  { id: "3", name: "gaming" },
];

// ----- Home page (Team 2 will put the feed here) -----
function HomePage() {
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
      <h1>Home</h1>
      <p>Welcome to our Reddit Clone!</p>
      <p>Team 2 will implement the feed here.</p>
    </MainLayout>
  );
}

// ----- Shown for any address that doesn't exist -----
function NotFoundPage() {
  return (
    <MainLayout>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go home</Link>
      </p>
    </MainLayout>
  );
}

export default function App() {
  const { authModal } = useAuth();

  return (
    <>
      {/* Which page to show, based on the address bar */}
      <Routes>
        <Route path="/" element={<HomePage />} />

        {/* Team 1 — Member A */}
        <Route path="/user/:username" element={<ProfilePage />} />

        {/* Team 1 — Member B adds theirs here, e.g. */}
        {/* <Route path="/r/:name" element={<CommunityPage />} /> */}
        {/* <Route path="/search" element={<SearchResultsPage />} /> */}

        {/* Team 2 / Team 3 add theirs here */}

        {/* Must stay LAST: catches any address not listed above */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {/* Log In / Sign Up popups, shown on top of any page */}
      {authModal === "login" && <LoginModal />}
      {authModal === "register" && <RegisterModal />}
    </>
  );
}
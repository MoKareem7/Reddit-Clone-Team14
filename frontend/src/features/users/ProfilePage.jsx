import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MainLayout from "../../shared/layout/MainLayout";
import { useAuth } from "../auth/AuthContext";
import { getUser } from "./usersApi";
import EditProfileForm from "./EditProfileForm";
import UserFeed from "../feed/components/UserFeed";
import "./users.css";

const TABS = ["Overview", "Posts", "Comments"];

// "2026-11-26T12:00:00Z" → "Nov 26, 2026"
const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// Big round avatar: the picture, or the first letter of the username
export function ProfileAvatar({ user, size = 72 }) {
  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className="profile-avatar" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="profile-avatar profile-avatar--letter"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      aria-hidden="true"
    >
      {user.username[0].toUpperCase()}
    </span>
  );
}

// Page at /user/:username
export default function ProfilePage({ layoutProps = {} }) {
  const { username } = useParams();               // the name in the address bar
  const { user: me, setUser: setMe } = useAuth(); // who is logged in

  // Which username this result belongs to, the profile, or the error
  const [result, setResult] = useState({ username: null, profile: null, error: null });
  const [activeTab, setActiveTab] = useState("Overview");
  const [editing, setEditing] = useState(false);

  // Load the profile whenever the username in the address changes
  useEffect(() => {
    let cancelled = false;
    getUser(username)
      .then((data) => !cancelled && setResult({ username, profile: data.user, error: null }))
      .catch((err) => !cancelled && setResult({ username, profile: null, error: err }));
    return () => {
      cancelled = true; // ignore a late answer if the user moved to another profile
    };
  }, [username]);

  const loading = result.username !== username;
  const { profile, error } = result;
  const isOwnProfile = !!me && !!profile && me.id === profile.id; // contract uses "id"

  // After saving in the edit popup: update this page AND the Navbar avatar
  function handleSaved(updatedUser) {
    setResult((r) => ({ ...r, profile: updatedUser }));
    setMe(updatedUser);
  }

  // ----- Loading -----
  if (loading) {
    return (
      <MainLayout {...layoutProps}>
        <div className="profile-loading" aria-busy="true">Loading profile…</div>
      </MainLayout>
    );
  }

  // ----- Not found / other error -----
  if (error) {
    return (
      <MainLayout {...layoutProps}>
        <div className="profile-empty">
          <h2>{error.status === 404 ? "Sorry, nobody on Reddit goes by that name." : "Something went wrong"}</h2>
          <p>{error.status === 404 ? "The username may be incorrect." : error.message}</p>
        </div>
      </MainLayout>
    );
  }

  // ----- Right-side "about" card -----
  const aboutCard = (
    <section className="profile-card" aria-label="About">
      <div className="profile-card__header">
        <h2 className="profile-card__name">{profile.displayName || profile.username}</h2>
      </div>

      {profile.bio && <p className="profile-card__bio">{profile.bio}</p>}

      <dl className="profile-card__stats">
        <div>
          <dt>Cake day</dt>
          <dd>{formatDate(profile.createdAt)}</dd>
        </div>
      </dl>
    </section>
  );

  // ----- The page -----
  return (
    <MainLayout {...layoutProps} rightSidebar={aboutCard}>
      <div className="profile">
        <header className="profile__header">
          <ProfileAvatar user={profile} size={72} />
          <div>
            <h1 className="profile__title">{profile.displayName || profile.username}</h1>
            <p className="profile__handle">u/{profile.username}</p>
          </div>
          {isOwnProfile && (
            <button type="button" className="profile-edit-button" onClick={() => setEditing(true)}>
              Edit profile
            </button>
          )}
          {me && !isOwnProfile && (
            <Link className="profile-chat-button" to={`/chat/${profile.id}`}>
              Chat
            </Link>
          )}
        </header>

        <div className="profile-about-mobile">{aboutCard}</div>

        <nav className="profile__tabs" aria-label="Profile sections">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`profile__tab ${activeTab === tab ? "profile__tab--active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        {/* Team 2 puts the user's posts here, Team 3 the comments */}
        {isOwnProfile && activeTab !== "Comments" ? (
          <UserFeed userId={profile.id} />
        ) : (
          <div className="profile-empty">
            <p>
              u/{profile.username} hasn&apos;t {activeTab === "Comments" ? "commented" : "posted"} yet
            </p>
          </div>
        )}
      </div>

      {editing && (
        <EditProfileForm user={profile} onClose={() => setEditing(false)} onSaved={handleSaved} />
      )}
    </MainLayout>
  );
}

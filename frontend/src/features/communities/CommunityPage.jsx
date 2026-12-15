import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { getCommunityById } from "./communitiesApi";
import JoinLeaveButton from "./JoinLeaveButton";
import "./communities.css";
import CommunityFeed from "../feed/components/CommunityFeed";

export default function CommunityPage({ onMembershipChanged }) {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (authLoading) return;
    let active = true;
    getCommunityById(id).then(({ community }) => {
      if (active) setResult({ id, user, revision, community });
    }).catch(error => {
      if (active) setResult({ id, user, revision, error: error.message });
    });
    return () => { active = false; };
  }, [id, user, authLoading, revision]);

  if (authLoading || !result || result.id !== id || result.user !== user || result.revision !== revision)
    return <p role="status">Loading community...</p>;
  if (result.error) return <section role="alert"><p>{result.error}</p><button onClick={() => setRevision(n => n + 1)}>Try again</button> <Link to="/communities">Browse communities</Link></section>;
  const { community } = result;
  function membershipChanged(updated) {
    setResult(previous => previous?.id === id && previous.user === user ? { ...previous, community: updated } : previous);
    onMembershipChanged?.();
  }
  return (
    <section className="community-detail">
      <Link
          to="/communities"
          className="community-back-link"
      >
          ← Back to communities
      </Link>
      <div className="community-banner">{community.bannerUrl && <img src={community.bannerUrl} alt="" />}</div>
      <header className="community-detail-heading">
        {community.iconUrl ? <img className="community-detail-icon" src={community.iconUrl} alt="" /> : <span className="community-placeholder community-detail-icon">{community.name[0].toUpperCase()}</span>}
        <div><h1>r/{community.name}</h1><p>{community.memberCount} members{community.isModerator ? " | Moderator" : ""}</p></div>
        <JoinLeaveButton key={id + ":" + (user?.id ?? user?._id ?? "guest")} community={community} onChanged={membershipChanged} />
      </header>
      <article className="community-about"><h2>About this community</h2><p>{community.description || "No description provided."}</p>
        {community.createdAt && <p>Created {new Date(community.createdAt).toLocaleDateString()}</p>}
      </article>

    {/* ==================== TEAM 2 - COMMUNITY FEED ==================== */}

    <section className="community-feed">

        <div className="community-feed-heading">

            <h2>Posts</h2>

            {user && community.isMember && (
                <Link
                    to={`/posts/create?communityId=${encodeURIComponent(id)}`}
                    className="community-create-link"
                >
                    + Create Post
                </Link>
            )}

        </div>

        <CommunityFeed communityId={id} />

    </section>
    </section>
  );
}

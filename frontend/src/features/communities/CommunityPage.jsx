import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    CalendarDays,
    Users,
    Plus,
    ShieldCheck,
    CheckCircle
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { getCommunityById } from "./communitiesApi";
import JoinLeaveButton from "./JoinLeaveButton";
import CommunityFormModal from "./CommunityFormModal";
import "./communities.css";
import CommunityFeed from "../feed/components/CommunityFeed";

export default function CommunityPage({ onMembershipChanged }) {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [editingCommunityId, setEditingCommunityId] = useState(null);
  const [aboutCommunityId, setAboutCommunityId] = useState(null);
  const showAbout = aboutCommunityId === id;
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
      <section className="community-detail" data-panel={showAbout ? "about" : "feed"}>

          {/* ==================== BACK BUTTON ==================== */}

          <Link
              to="/communities"
              className="community-back-link"
          >
              <ArrowLeft size={19} />

              <span>Back to communities</span>
          </Link>


          {/* ==================== COMMUNITY BANNER ==================== */}

          <div className="community-banner">

              {community.bannerUrl && (
                  <img
                      src={community.bannerUrl}
                      alt=""
                  />
              )}

          </div>


          {/* ==================== COMMUNITY HEADER ==================== */}

          <header className="community-detail-heading">

              {community.iconUrl ? (

                  <img
                      className="community-detail-icon"
                      src={community.iconUrl}
                      alt=""
                  />

              ) : (

                  <span className="community-placeholder community-detail-icon">
                      {community.name[0].toUpperCase()}
                  </span>

              )}

              <div className="community-detail-identity">

                  <h1>r/{community.name}</h1>
                  <p className="community-mobile-members">
                      {community.memberCount.toLocaleString()} {community.memberCount === 1 ? "member" : "members"}
                  </p>

              </div>


              {/* ==================== COMMUNITY ACTIONS ==================== */}

              <div className="community-header-actions">

                  {user && community.isMember && (

                      <Link
                          to={`/posts/create?communityId=${encodeURIComponent(id)}`}
                          className="community-create-post-link"
                      >
                          <Plus size={19} />

                          <span>Create Post</span>
                      </Link>

                  )}

                  {community.isModerator && (
                      <button type="button" className="community-create-post-link"
                          onClick={() => setEditingCommunityId(id)}>
                          Edit images
                      </button>
                  )}

                  <JoinLeaveButton
                      key={id + ":" + (user?.id ?? user?._id ?? "guest")}
                      community={community}
                      onChanged={membershipChanged}
                  />

              </div>

          </header>


          <div className="community-mobile-tabs" role="group" aria-label="Community sections">
              <button type="button" aria-pressed={!showAbout} onClick={() => setAboutCommunityId(null)}>
                  Feed
              </button>
              <button type="button" aria-pressed={showAbout} onClick={() => setAboutCommunityId(id)}>
                  About
              </button>
          </div>

          {/* ==================== COMMUNITY BODY ==================== */}

          <div className="community-body">

              {/* ==================== TEAM 2 - COMMUNITY FEED ==================== */}

              <section
                  className="community-feed"
                  aria-label="Community posts"
              >

                  <CommunityFeed key={community.iconUrl} communityId={id} />

              </section>


              {/* ==================== COMMUNITY INFORMATION ==================== */}

              <aside
                  className="community-info-panel"
                  aria-label="About this community"
              >

                  <h2>About this community</h2>

                  <p className="community-info-description">
                      {community.description ||
                          "No description provided."}
                  </p>


                  <div className="community-info-divider" />


                  {/* Member count */}

                  <div className="community-info-members">

                      <Users size={20} />

                      <div>

                          <strong>
                              {community.memberCount.toLocaleString()}
                          </strong>

                          <span>
                              {community.memberCount === 1
                                  ? "Member"
                                  : "Members"}
                          </span>

                      </div>

                  </div>


                  {/* Creation date */}

                  {community.createdAt && (

                      <div className="community-info-row">

                          <CalendarDays size={18} />

                          <span>
                              Created{" "}
                              {new Date(
                                  community.createdAt
                              ).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric"
                              })}
                          </span>

                      </div>

                  )}


                  {/* Membership status */}

                  {community.isMember && (

                      <div className="community-info-row">

                          <CheckCircle size={18} />

                          <span>Joined</span>

                      </div>

                  )}


                  {/* Moderator status */}

                  {community.isModerator && (

                      <div className="community-info-row">

                          <ShieldCheck size={18} />

                          <span>Community moderator</span>

                      </div>

                  )}

              </aside>

          </div>

          {community.isModerator && editingCommunityId === id && (
              <CommunityFormModal key={id} community={community}
                  onClose={() => setEditingCommunityId(null)}
                  onSaved={updated => {
                      membershipChanged(updated);
                      setEditingCommunityId(null);
                  }} />
          )}

      </section>
  );
}

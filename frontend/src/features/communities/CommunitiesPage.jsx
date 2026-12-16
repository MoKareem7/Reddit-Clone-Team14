import { useEffect, useState } from "react";
import { ChevronRight, ArrowLeft, TrendingUp } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { discoverCommunities } from "./communitiesApi";
import SearchBox from "../search/SearchBox";
import JoinLeaveButton from "./JoinLeaveButton";
import "./communities.css";

function CommunityCard({ community, onMembershipChanged }) {
  return <article className="discover-card">
    <div className="discover-card-heading">
      <Link to={`/communities/${community.id}`} className="discover-card-identity">
        {community.iconUrl ? <img src={community.iconUrl} alt="" /> : <span className="community-placeholder" aria-hidden="true">{community.name[0].toUpperCase()}</span>}
        <span><strong>r/{community.name}</strong><small>{community.memberCount.toLocaleString()} {community.memberCount === 1 ? "member" : "members"}</small></span>
      </Link>
      <JoinLeaveButton community={community} onChanged={onMembershipChanged} />
    </div>
    <Link className="discover-card-description" to={`/communities/${community.id}`}>
      {community.description || "View community"}
    </Link>
  </article>;
}

function CommunityCards({ communities, onMembershipChanged, rail = false }) {
  return <div className={rail ? "discover-card-rail" : "discover-card-grid"}>
    {communities.map(community => <CommunityCard key={community.id} community={community} onMembershipChanged={onMembershipChanged} />)}
  </div>;
}

export default function CommunitiesPage({ onMembershipChanged }) {
  const { user, loading: authLoading } = useAuth();
  const [params, setParams] = useSearchParams();
  const topic = params.get("topic") || "all";
  const pageValue = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    discoverCommunities({ topic, page, signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setLoaded({ user, topic, page, revision, data });
    }).catch(error => {
      if (!controller.signal.aborted) setLoaded({ user, topic, page, revision, error: error.message });
    });
    return () => controller.abort();
  }, [topic, page, revision, user, authLoading]);

  const current = loaded?.user === user && loaded?.topic === topic && loaded?.page === page && loaded?.revision === revision ? loaded : null;
  const data = current?.data;
  const selectedTopic = data?.topics.find(item => item.id === topic);

  function selectTopic(nextTopic, nextPage = 1) {
    setParams(nextTopic === "all" && nextPage === 1 ? {} : { topic: nextTopic, page: String(nextPage) });
  }

  function membershipChanged() {
    setRevision(previous => previous + 1);
    onMembershipChanged?.();
  }

  return (
    <section className="communities-page discover-page">
    <header className="communities-heading">

        <div>
            <h1>Discover communities</h1>
            <p>Find groups that share your interests.</p>
        </div>

        <Link
            to="/communities/create"
            className="community-create-link"
        >
            Create community
        </Link>

    </header>
      <SearchBox communitiesOnly className="search-box community-search-box" />
      {authLoading || !current ? <p role="status">Loading communities...</p> : current.error ? (
        <div className="community-error-box" role="alert">

            <p className="community-error">
                {current.error}
            </p>

            <div className="community-error-actions">

                <button
                    type="button"
                    className="community-retry-button"
                    onClick={() => setRevision(n => n + 1)}
                >
                    Try again
                </button>

                <button
                    type="button"
                    className="community-retry-button"
                    onClick={() => selectTopic("all")}
                >
                    View all communities
                </button>

            </div>

        </div>
      ) : data && <>
        <section aria-labelledby="discover-topics-heading" className="discover-section">
          <h2 id="discover-topics-heading">Explore by topic</h2>
          <div className="discover-topics">
            <button type="button" aria-pressed={topic === "all"} onClick={() => selectTopic("all")}>All topics</button>
            {data.topics.map(item => <button type="button" key={item.id} aria-pressed={topic === item.id} onClick={() => selectTopic(item.id)}>{item.label}</button>)}
          </div>
        </section>
        {topic === "all" && page === 1 && <>
          {data.featured.length > 0 && <section className="discover-section" aria-labelledby="featured-heading">
            <h2 id="featured-heading">Communities to explore</h2>
            <CommunityCards communities={data.featured} onMembershipChanged={membershipChanged} rail />
          </section>}
          {data.topics.filter(item => item.count > 0 && item.id !== "other").slice(0, 4).map(item => <section className="discover-section" key={item.id}>
            <div className="discover-section-heading"><h2>{item.label}</h2><button className="discover-view-link" onClick={() => selectTopic(item.id)}>View all <ChevronRight size={17} /></button></div>
            <CommunityCards communities={item.communities} onMembershipChanged={membershipChanged} rail />
          </section>)}
          <section className="discover-section" aria-labelledby="charts-heading">
            <h2 id="charts-heading" className="discover-chart-heading"><TrendingUp size={22} /> Community rankings</h2>
            <p className="discover-muted">Browse each topic, ranked by total members.</p>
            <div className="discover-chart-list">
              {data.topics.map(item => <button className="discover-chart-row" type="button" key={item.id} onClick={() => selectTopic(item.id)}>
                <span>{item.label}</span><small>{item.count} {item.count === 1 ? "community" : "communities"}</small><ChevronRight size={19} aria-hidden="true" />
              </button>)}
            </div>
          </section>
        </>}
        <section className="discover-section" aria-labelledby="all-communities-heading">
          <div className="discover-section-heading"><h2 id="all-communities-heading">{selectedTopic ? `${selectedTopic.label} communities` : "All communities"}</h2>
            {topic !== "all" && <button className="discover-view-link" onClick={() => selectTopic("all")}><ArrowLeft size={17} /> All topics</button>}</div>
          <p className="discover-muted">{data.pagination.totalItems} {data.pagination.totalItems === 1 ? "community" : "communities"} · Ranked by members</p>
          {data.communities.length === 0 ? <p>No communities found in this topic yet.</p> : <CommunityCards communities={data.communities} onMembershipChanged={membershipChanged} />}
          {(page > 1 || data.pagination.totalPages > 1) && <nav className="community-pagination" aria-label="Community pages">
            <button disabled={page === 1} onClick={() => selectTopic(topic, page - 1)}>Previous</button>
            <span>Page {page} of {Math.max(1, data.pagination.totalPages)}</span>
            <button disabled={page >= data.pagination.totalPages} onClick={() => selectTopic(topic, page + 1)}>Next</button>
          </nav>}
        </section>
      </>}
    </section>
  );
}

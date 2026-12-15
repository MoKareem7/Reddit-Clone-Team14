import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { getCommunities } from "./communitiesApi";
import "./communities.css";

export default function CommunitiesPage() {
  const { user, loading: authLoading } = useAuth();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loadedFor, setLoadedFor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    getCommunities({ page, limit: 10 })
      .then(data => { if (active) { setResult(data); setError(""); } })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) { setLoadedFor({ user, page, revision }); setLoading(false); } });
    return () => { active = false; };
  }, [page, revision, user, authLoading]);

  function changePage(nextPage) {
    setLoading(true);
    setError("");
    setPage(nextPage);
  }

  function retry() {
    setLoading(true);
    setError("");
    setRevision(previous => previous + 1);
  }

  return (
    <section className="communities-page">
      <header className="communities-heading">
        <div><h1>Discover communities</h1><p>Find groups that share your interests.</p></div>
        <Link className="community-create-link" to="/communities/create">Create community</Link>
      </header>
      {authLoading || loading || !loadedFor || loadedFor.user !== user || loadedFor.page !== page || loadedFor.revision !== revision ? <p role="status">Loading communities…</p> : error ? (
        <div className="community-error-box" role="alert">
            <p className="community-error">{error}</p>

            <button
                type="button"
                className="community-retry-button"
                onClick={retry}
            >
                Try again
            </button>
        </div>
      ) : result && (
        <>
          {result.communities.length === 0 && <p>No communities found.</p>}
          <ul className="community-list">
            {result.communities.map(community => (
              <li key={community.id} className="community-list-item">
                <Link to={`/communities/${community.id}`} className="community-list-link">
                  {community.iconUrl ? <img src={community.iconUrl} alt="" /> : <span className="community-placeholder" aria-hidden="true">{community.name.charAt(0).toUpperCase()}</span>}
                  <div><h2>r/{community.name}</h2><small>{community.memberCount} members{community.isMember ? " · Joined" : ""}</small><p>{community.description}</p></div>
                </Link>
              </li>
            ))}
          </ul>
          {(page > 1 || result.pagination.totalPages > 1) && (
            <nav className="community-pagination" aria-label="Community pages">
              <button disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
              <span>Page {page} of {Math.max(1, result.pagination.totalPages)}</span>
              <button disabled={page >= result.pagination.totalPages} onClick={() => changePage(page + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { search } from "./searchApi";
import "../communities/communities.css";
import "./search.css";

export default function SearchResultsPage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const type = params.get("type") === "users" ? "users" : "communities";
  const rawPage = Number(params.get("page") ?? 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const { user, loading: authLoading } = useAuth();
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(null);
  const validQuery = q.length > 0 && q.length <= 100;

  useEffect(() => {
    if (!validQuery || authLoading) return;
    let active = true;
    search({ q, type, page }).then(data => {
      if (active) setLoaded({ q, type, page, user, revision, data });
    }).catch(error => {
      if (active) setLoaded({ q, type, page, user, revision, error: error.message });
    });
    return () => { active = false; };
  }, [q, type, page, user, revision, validQuery, authLoading]);

  const current = loaded && loaded.q === q && loaded.type === type && loaded.page === page && loaded.user === user && loaded.revision === revision ? loaded : null;
  function changeSearch(nextType, nextPage = 1) {
    setParams({ q, type: nextType, page: String(nextPage) });
  }

  return (
    <section className="communities-page search-results">
      <header><h1>{q ? `Search results for “${q}”` : "Search"}</h1></header>
      <nav className="search-tabs" aria-label="Search result types">
        <button type="button" aria-pressed={type === "communities"} onClick={() => changeSearch("communities")}>Communities</button>
        <button type="button" aria-pressed={type === "users"} onClick={() => changeSearch("users")}>Users</button>
      </nav>
      {!validQuery ? <p>{q ? "Search queries must be at most 100 characters." : "Enter a search term in the search bar."} <Link to="/communities">Discover communities</Link></p>
        : authLoading || !current ? <p role="status">Searching…</p>
        : current.error ? <div role="alert"><p className="community-error">{current.error}</p><button onClick={() => setRevision(n => n + 1)}>Try again</button></div>
        : <>
          <p className="search-count">{current.data.pagination.totalItems} {type === "communities" ? "communities" : "users"} found</p>
          {current.data.results.length === 0 && <p>No {type} found on this page. Try a different search.</p>}
          <ul className="community-list">
            {current.data.results.map(result => {
              const community = type === "communities";
              const name = community ? result.name : result.username;
              const avatar = community ? result.iconUrl : result.avatarUrl;
              return <li className="community-list-item" key={result.id}>
                <Link className="community-list-link" to={community ? `/communities/${result.id}` : `/user/${encodeURIComponent(name)}`}>
                  {avatar ? <img src={avatar} alt="" /> : <span className="community-placeholder" aria-hidden="true">{name[0].toUpperCase()}</span>}
                  <div><h2>{community ? "r/" : "u/"}{name}</h2>
                    <small>{community ? `${result.memberCount} members${result.isMember ? " · Joined" : ""}` : result.displayName}</small>
                    <p>{community ? result.description : result.bio}</p>
                  </div>
                </Link>
              </li>;
            })}
          </ul>
          {(page > 1 || current.data.pagination.totalPages > 1) && <nav className="community-pagination" aria-label="Search pages">
            <button disabled={page === 1} onClick={() => changeSearch(type, page - 1)}>Previous</button>
            <span>Page {page} of {Math.max(1, current.data.pagination.totalPages)}</span>
            <button disabled={page >= current.data.pagination.totalPages} onClick={() => changeSearch(type, page + 1)}>Next</button>
          </nav>}
        </>}
    </section>
  );
}

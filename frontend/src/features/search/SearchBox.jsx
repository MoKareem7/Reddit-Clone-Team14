import { useEffect, useId, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { search } from "./searchApi";
import "./search.css";

function SearchForm({ initialQuery, type, className, placeholder, communitiesOnly }) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loaded, setLoaded] = useState(null);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const listId = useId();
  const q = query.trim();
  const showSuggestions = open && Boolean(q);

  useEffect(() => {
    if (!showSuggestions || authLoading) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const types = communitiesOnly ? ["communities"] : ["communities", "users"];
        const groups = await Promise.all(types.map(async category => {
          const { results } = await search({ q, type: category, limit: 4, signal: controller.signal });
          return { category, results };
        }));
        if (!controller.signal.aborted) setLoaded({ q, user, groups });
      } catch {
        if (!controller.signal.aborted) setLoaded({ q, user, error: true });
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, user, authLoading, showSuggestions, communitiesOnly]);

  const current = loaded?.q === q && loaded?.user === user ? loaded : null;
  const groups = current?.groups?.filter(group => group.results.length > 0) ?? [];
  const suggestions = groups.flatMap(({ category, results }) => results.map(result => ({ category, result })));
  const selected = activeIndex >= 0 && activeIndex <= suggestions.length ? activeIndex : -1;

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function fullSearch() {
    if (!q) return;
    close();
    navigate(`/search?${new URLSearchParams({ q, type })}`);
  }

  function choose(index) {
    const item = suggestions[index];
    if (!item) return fullSearch();
    close();
    navigate(item.category === "communities" ? `/communities/${item.result.id}` : `/user/${encodeURIComponent(item.result.username)}`);
  }

  function submit(event) {
    event.preventDefault();
    if (showSuggestions && selected >= 0) choose(selected);
    else fullSearch();
  }

  function keyDown(event) {
    if (event.key === "Escape") {
      close();
      event.stopPropagation();
    } else if (q && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
      const count = suggestions.length + 1;
      setActiveIndex(previous => event.key === "ArrowDown"
        ? (previous + 1) % count
        : (previous <= 0 ? count - 1 : previous - 1));
    }
  }

  return (
    <form role="search" aria-label={placeholder} className={`${className} autocomplete-search`} onSubmit={submit}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <button type="submit" aria-label="Submit search" disabled={!query.trim()}><Search size={19} /></button>
      <input type="search" role="combobox" aria-label={placeholder} placeholder={placeholder} value={query}
        maxLength={100} autoComplete="off" aria-autocomplete="list" aria-expanded={showSuggestions}
        aria-controls={showSuggestions ? listId : undefined}
        aria-activedescendant={showSuggestions && selected >= 0 ? `${listId}-${selected}` : undefined}
        onFocus={() => setOpen(true)} onKeyDown={keyDown}
        onChange={event => { setQuery(event.target.value); setOpen(true); setActiveIndex(-1); }} />
      <img className="search-logo" src="/redditna-logo.png" alt="" aria-hidden="true" />
      {showSuggestions && <div className="search-suggestions">
        {authLoading || !current ? <p className="suggestion-status" role="status">Searching…</p>
          : current.error ? <p className="suggestion-status" role="status">Suggestions unavailable. Try a full search.</p>
          : suggestions.length === 0 && <p className="suggestion-status" role="status">No matching {communitiesOnly ? "communities" : "communities or users"}.</p>}
        <div role="listbox" id={listId} aria-label="Search suggestions">
          {groups.map(({ category, results }) => <div role="group" aria-label={category === "communities" ? "Communities" : "Users"} key={category}>
            <p className="suggestion-heading" aria-hidden="true">{category === "communities" ? "Communities" : "Users"}</p>
            {results.map(result => {
              const index = suggestions.findIndex(item => item.category === category && item.result.id === result.id);
              const community = category === "communities";
              const name = community ? result.name : result.username;
              const icon = community ? result.iconUrl : result.avatarUrl;
              return <div key={result.id} id={`${listId}-${index}`} role="option" aria-selected={selected === index}
                className="suggestion-option" onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}>
                {icon ? <img src={icon} alt="" /> : <span className="suggestion-avatar" aria-hidden="true">{name[0].toUpperCase()}</span>}
                <span className="suggestion-text"><strong>{community ? "r/" : "u/"}{name}</strong>
                  <small>{community ? `${result.memberCount} members` : result.displayName || "User"}</small></span>
              </div>;
            })}
          </div>)}
          <div role="option" id={`${listId}-${suggestions.length}`} aria-selected={selected === suggestions.length}
            className="suggestion-option suggestion-full" onMouseDown={event => event.preventDefault()} onClick={fullSearch}>
            <Search size={19} /><span>Search for &quot;{q}&quot;</span>
          </div>
        </div>
      </div>}
    </form>
  );
}

export default function SearchBox({ communitiesOnly = false, className = "search-box" }) {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const onSearchPage = location.pathname === "/search";
  const initialQuery = onSearchPage ? params.get("q") ?? "" : "";
  const type = !communitiesOnly && onSearchPage && params.get("type") === "users" ? "users" : "communities";
  return <SearchForm key={`${location.pathname}:${initialQuery}:${type}`} initialQuery={initialQuery} type={type}
    className={className} communitiesOnly={communitiesOnly} placeholder={communitiesOnly ? "Search communities" : "Search Redditna"} />;
}

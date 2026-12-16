import { House, Compass, Plus, Hash, ChevronDown } from "lucide-react";
import { NavLink } from "react-router-dom";

const itemClass = ({ isActive }) => "sidebar-link" + (isActive ? " active" : "");

export default function Sidebar({ communities = [], communityError, onNavigate }) {
  return (
    <nav className="sidebar-navigation" aria-label="Main navigation">
      <NavLink to="/" end className={itemClass} onClick={onNavigate}>
        <House size={20} /><span>Home</span>
      </NavLink>
      <hr />
      <NavLink to="/communities" end className={itemClass} onClick={onNavigate}>
        <Compass size={20} /><span>Discover communities</span>
      </NavLink>
      <NavLink to="/communities/create" className={itemClass} onClick={onNavigate}>
        <Plus size={20} /><span>Start a community</span>
      </NavLink>
      <hr />
      <details open className="sidebar-communities-section">
        <summary className="sidebar-heading sidebar-community-summary">Your communities <ChevronDown size={17} aria-hidden="true" /></summary>
        {communityError && <p className="sidebar-heading" role="alert">{communityError}</p>}
        <div>
          {communities.map(community => (
            <NavLink key={community.id} to={`/communities/${community.id}`} className={itemClass} onClick={onNavigate}>
              {community.iconUrl ? <img src={community.iconUrl} alt="" width={20} height={20} style={{ objectFit: "cover", borderRadius: "50%", flexShrink: 0 }} /> : <Hash size={20} />}
              <span>r/{community.name}</span>
            </NavLink>
          ))}
        </div>
      </details>
    </nav>
  );
}

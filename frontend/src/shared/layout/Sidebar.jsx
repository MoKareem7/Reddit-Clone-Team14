import { House, Users, PlusCircle, Hash } from "lucide-react";
import { NavLink } from "react-router-dom";

const itemClass = ({ isActive }) => "sidebar-link" + (isActive ? " active" : "");

export default function Sidebar({ communities = [], communityError, onNavigate }) {
  return (
    <nav className="sidebar-navigation" aria-label="Main navigation">
      <NavLink to="/" end className={itemClass} onClick={onNavigate}>
        <House size={20} /><span>Home</span>
      </NavLink>
      <NavLink to="/communities" end className={itemClass} onClick={onNavigate}>
        <Users size={20} /><span>Communities</span>
      </NavLink>
      <hr />
      <section>
        <h2 className="sidebar-heading">Your communities</h2>
        {communityError && <p className="sidebar-heading" role="alert">{communityError}</p>}
        <div>
          {communities.map(community => (
            <NavLink key={community.id} to={`/communities/${community.id}`} className={itemClass} onClick={onNavigate}>
              {community.iconUrl ? <img src={community.iconUrl} alt="" width={20} height={20} style={{ objectFit: "cover", borderRadius: "50%", flexShrink: 0 }} /> : <Hash size={20} />}
              <span>r/{community.name}</span>
            </NavLink>
          ))}
          <NavLink to="/communities/create" className={itemClass} onClick={onNavigate}>
            <PlusCircle size={20} /><span>Create Community</span>
          </NavLink>
        </div>
      </section>
    </nav>
  );
}

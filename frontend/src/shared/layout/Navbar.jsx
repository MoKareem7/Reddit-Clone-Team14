import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, User, LogOut, MessageCircle } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import ThemeToggle from "../ui/ThemeToggle";
import SearchBox from "../../features/search/SearchBox";
import "../../features/auth/auth.css";

// Round avatar: the user's picture, or the first letter of their username
function Avatar({ user, size = 32 }) {
  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className="nav-avatar" style={{ width: size, height: size }} />;
  }
  return (
    <span className="nav-avatar nav-avatar--letter" style={{ width: size, height: size }} aria-hidden="true">
      {user.username[0].toUpperCase()}
    </span>
  );
}

// The menu that opens when you click your avatar
function UserMenu({ user }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close when clicking outside the menu or pressing Esc
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function handleLogout() {
    setOpen(false);
    await logout();
    navigate("/"); // back to the home page
  }

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        type="button"
        className="user-menu__button"
        aria-label="Open profile menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Avatar user={user} />
      </button>

      {open && (
        <div className="user-menu__dropdown" role="menu">
          <Link
            to={`/user/${user.username}`}
            className="user-menu__item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <Avatar user={user} size={32} />
            <span className="user-menu__text">
              <span>View Profile</span>
              <small>u/{user.username}</small>
            </span>
          </Link>

          <hr className="user-menu__divider" />

          <ThemeToggle />

          <hr className="user-menu__divider" />

          <button type="button" className="user-menu__item" role="menuitem" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Log Out</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar({ onMenuClick, menuOpen }) {
  const { user, loading, openLogin } = useAuth();

  return (
    <header className="navbar">
      <button className="menu-button" onClick={onMenuClick} aria-label="Toggle menu" aria-expanded={menuOpen}>
        <Menu size={22} />
      </button>

      <Link to="/" className="brand">
        <span className="brand-logo">T</span>
        <span className="brand-name">Team 14</span>
      </Link>

      <SearchBox />

      {/* Right side: Member A */}
      <div className="navbar-actions">
        {loading ? null : user ? (
          <>
            <NavLink to="/chat" className="navbar-chat-link" aria-label="Chats" title="Chats">
              <MessageCircle size={22} aria-hidden="true" />
            </NavLink>
            <UserMenu user={user} />
          </>
        ) : (
          // Logged out: Log In button (opens the popup)
          <button type="button" className="login-button" onClick={openLogin}>
            <User size={18} />
            <span>Log In</span>
          </button>
        )}
      </div>
    </header>
  );
}

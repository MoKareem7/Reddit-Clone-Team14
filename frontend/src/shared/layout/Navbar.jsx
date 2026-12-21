// ==================== SHARED IMPORTS ====================

import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useMatch, useNavigate } from "react-router-dom";

import {
    Plus,
    Menu,
    User,
    LogOut,
    MessageCircle,
    Search,
    X
} from "lucide-react";

import ThemeToggle from "../ui/ThemeToggle";
import SearchBox from "../../features/search/SearchBox";

// ==================== TEAM 1 - AUTH IMPORTS ====================

import { useAuth } from "../../features/auth/AuthContext";
import "../../features/auth/auth.css";


// ==================== USER AVATAR ====================

function Avatar({ user, size = 32 }) {

    if (user.avatarUrl) {

        return (
            <img
                src={user.avatarUrl}
                alt=""
                className="nav-avatar"
                style={{ width: size, height: size }}
            />
        );
    }

    return (
        <span
            className="nav-avatar nav-avatar--letter"
            style={{ width: size, height: size }}
            aria-hidden="true"
        >
            {user.username[0].toUpperCase()}
        </span>
    );
}


// ==================== USER MENU ====================

function UserMenu({ user }) {

    const { logout } = useAuth();

    const navigate = useNavigate();

    const [open, setOpen] = useState(false);

    const menuRef = useRef(null);


    // Close menu when clicking outside or pressing Escape
    useEffect(() => {

        if (!open) return;

        const onClick = event => {

            if (!menuRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };

        const onKey = event => {

            if (event.key === "Escape") {
                setOpen(false);
            }
        };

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

        navigate("/");
    }


    return (

        <div className="user-menu" ref={menuRef}>

            <button
                type="button"
                className="user-menu__button"
                aria-label="Open profile menu"
                aria-expanded={open}
                onClick={() => setOpen(previous => !previous)}
            >
                <Avatar user={user} />
            </button>


            {open && (

                <div className="user-menu__dropdown" role="menu">

                    {/* View Profile */}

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


                    {/* Theme Toggle */}

                    <ThemeToggle />


                    <hr className="user-menu__divider" />


                    {/* Logout */}

                    <button
                        type="button"
                        className="user-menu__item"
                        role="menuitem"
                        onClick={handleLogout}
                    >
                        <LogOut size={20} />
                        <span>Log Out</span>
                    </button>

                </div>

            )}

        </div>

    );
}


// ==================== SHARED NAVBAR ====================

export default function Navbar({ onMenuClick, menuOpen }) {

    const {
        user,
        loading,
        openLogin
    } = useAuth();

    const communityMatch = useMatch("/communities/:id");
    const communityId = communityMatch?.params.id;
    const communityPage = Boolean(communityId && communityId !== "create");
    const [searchCommunityId, setSearchCommunityId] = useState(null);
    const searchOpen = communityPage && searchCommunityId === communityId;
    const navbarRef = useRef(null);

    useEffect(() => {
        if (searchOpen && window.matchMedia("(max-width: 767px)").matches) {
            navbarRef.current?.querySelector(".search-box input")?.focus();
        }
    }, [searchOpen]);

    return (

        <header ref={navbarRef} className={`navbar${communityPage ? " navbar--community" : ""}${searchOpen ? " navbar--search-open" : ""}`}>

            <div className="navbar-brand-group">
                {/* ==================== SIDEBAR TOGGLE ==================== */}

                <button
                    type="button"
                    className="menu-button"
                    onClick={onMenuClick}
                    aria-label="Toggle menu"
                    aria-expanded={menuOpen}
                >
                    <Menu size={22} />
                </button>


                {/* ==================== BRAND ==================== */}

                <Link to="/" className="brand" aria-label="Redditna home">

                    <img className="brand-logo" src="/redditna-logo.png" alt="" />

                    <span className="brand-name">
                        Redditna
                    </span>

                </Link>
            </div>


            {/* ==================== TEAM 1 - SEARCH ==================== */}

            <SearchBox />

            {/* ==================== NAVBAR ACTIONS ==================== */}

            <div className="navbar-actions">

                {communityPage && (
                    <button
                        type="button"
                        className="community-search-toggle"
                        aria-label={searchOpen ? "Close search" : "Open search"}
                        aria-expanded={searchOpen}
                        onClick={() => setSearchCommunityId(searchOpen ? null : communityId)}
                    >
                        {searchOpen ? <X size={20} /> : <Search size={20} />}
                    </button>
                )}

                {loading ? null : user ? (

                    <>

                        {/* TEAM 2 - CREATE POST */}

                        <Link
                            to="/posts/create"
                            className="create-button"
                            aria-label="Create post"
                            title="Create post"
                        >
                            <Plus size={19} />
                            <span>Create post</span>
                        </Link>


                        {/* TEAM 1 - CHAT */}
                        <NavLink to="/chat" className="navbar-chat-link" aria-label="Chats" title="Chats">
                            <MessageCircle size={22} aria-hidden="true" />
                        </NavLink>

                        {/* TEAM 1 - USER MENU */}

                        <UserMenu user={user} />

                    </>

                ) : (

                    <>

                        {/* GUEST THEME TOGGLE */}

                        <ThemeToggle />


                        {/* TEAM 1 - LOGIN */}

                        <button
                            type="button"
                            className="login-button"
                            onClick={openLogin}
                        >
                            <User size={18} aria-hidden="true" />
                            <span>Log In</span>
                        </button>

                    </>

                )}

            </div>

        </header>

    );
}

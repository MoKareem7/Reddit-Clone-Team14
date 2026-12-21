
import { useState } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

export default function MainLayout({ children, rightSidebar, showRightSidebarOnMobile = false, communities = [], communityError }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <Navbar onMenuClick={() => setMenuOpen(open => !open)} menuOpen={menuOpen} />
      <div className="app-shell">
        <aside className={`left-sidebar ${menuOpen ? "open" : ""}`}>
          <Sidebar communities={communities} communityError={communityError}
            onNavigate={() => setMenuOpen(false)} />
        </aside>
        {menuOpen && (
          <button className="sidebar-overlay"
            onClick={() => setMenuOpen(false)} aria-label="Close menu" />
        )}
        <div className={`content-layout${rightSidebar ? " with-right" : ""}${showRightSidebarOnMobile ? " content-layout--stack-right" : ""}`}>
          <main className="main-content">{children}</main>
          {rightSidebar && <aside className="right-sidebar">{rightSidebar}</aside>}
        </div>
      </div>
    </>
  );
}

import {
  BarChart3,
  CircleHelp,
  FileText,
  History,
  House,
  LogOut,
  Scale,
  Settings2,
  UserRound,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { clearPreviewUser, getPreviewUser } from "../services/workspaceStorage";

function WorkspaceLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = getPreviewUser();
  const pageNames = {
    "/dashboard": "Overview",
    "/analyze": "Analyze",
    "/history": "Recent analysis",
    "/reports": "Reports",
    "/help": "About & help",
    "/settings": "Settings",
    "/profile": "Profile",
  };
  const pageName = pageNames[pathname] || (pathname.startsWith("/personal-analysis/") ? "Contributor analysis" : "Overview");

  function handleLogout() {
    clearPreviewUser();
    navigate("/", { replace: true });
  }

  return (
    <div className="workspace-layout">
      <aside className="workspace-sidebar">
        <Link className="brand workspace-brand" to="/dashboard" aria-label="CodeCourt home">
          <span className="brand-mark"><Scale aria-hidden="true" size={20} /></span>
          <span>CodeCourt</span>
        </Link>

        <div className="workspace-section-label">WORKSPACE</div>
        <nav className="workspace-nav" aria-label="Workspace">
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/dashboard"
            end
          >
            <House aria-hidden="true" size={17} />
            <span>Home</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/analyze"
            end
          >
            <BarChart3 aria-hidden="true" size={17} />
            <span>Analyze</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/history"
          >
            <History aria-hidden="true" size={17} />
            <span>Recent analysis</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/reports"
          >
            <FileText aria-hidden="true" size={17} />
            <span>Reports</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/help"
          >
            <CircleHelp aria-hidden="true" size={17} />
            <span>About &amp; help</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/profile"
          >
            <UserRound aria-hidden="true" size={17} />
            <span>Profile</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/settings"
          >
            <Settings2 aria-hidden="true" size={17} />
            <span>Settings</span>
          </NavLink>
        </nav>

        <div className="workspace-sidebar-footer">
          <span className="workspace-footer-mark"><Scale aria-hidden="true" size={16} /></span>
          <span>
            <strong>CodeCourt</strong>
            <span>Preview workspace</span>
          </span>
          <button type="button" className="workspace-logout-button" onClick={handleLogout} aria-label="Log out" title="Log out">
            <LogOut aria-hidden="true" size={15} />
          </button>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <strong>{pageName}</strong>
          </div>
          <div className="workspace-topbar-actions">
            <span className="workspace-status"><span className="status-dot" /> Preview mode</span>
            <Link to="/profile" className="workspace-user-link" aria-label="Open profile">
              <span className="workspace-user-avatar">{(user?.name || "CC").split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}</span>
              <span>{user?.name || "Your profile"}</span>
            </Link>
          </div>
        </header>
        <div className="workspace-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default WorkspaceLayout;

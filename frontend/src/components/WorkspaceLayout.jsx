import {
  BarChart3,
  BrainCircuit,
  CircleHelp,
  FileText,
  History,
  House,
  Scale,
  Settings2,
  UserRound,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { getPreviewUser } from "../services/workspaceStorage";

function WorkspaceLayout() {
  const { pathname } = useLocation();
  const user = getPreviewUser();
  const pageNames = {
    "/dashboard": "Overview",
    "/analyze": "Analyze",
    "/history": "Recent analysis",
    "/reports": "Reports",
    "/help": "About & help",
    "/settings": "Settings",
    "/profile": "Profile",
    "/model-features": "Model features",
  };
  const pageName = pageNames[pathname] || (pathname.startsWith("/model-features/") ? "Model feature details" : pathname.startsWith("/personal-analysis/") ? "Contributor analysis" : "Overview");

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
            to="/model-features"
          >
            <BrainCircuit aria-hidden="true" size={17} />
            <span>Model features</span>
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

      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <strong>{pageName}</strong>
          </div>
          <div className="workspace-topbar-actions">
            <span className="workspace-status"><span className="status-dot" /> Signed in</span>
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

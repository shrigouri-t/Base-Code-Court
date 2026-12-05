import { Activity, BarChart3, BrainCircuit, Database, History, House, Scale } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

function WorkspaceLayout() {
  const { pathname } = useLocation();
  const pageName = pathname === "/history"
    ? "History"
    : pathname === "/signals"
      ? "Signals"
      : pathname === "/data-explorer"
        ? "Data Explorer"
        : pathname === "/ml-engine"
          ? "ML Engine"
          : pathname === "/analyze"
            ? "Analyze"
            : pathname.startsWith("/personal-analysis/")
              ? "Contributor analysis"
              : "Overview";

  return (
    <div className="workspace-layout">
      <aside className="workspace-sidebar">
        <Link className="brand workspace-brand" to="/" aria-label="CodeCourt home">
          <span className="brand-mark"><Scale aria-hidden="true" size={20} /></span>
          <span>CodeCourt</span>
        </Link>

        <div className="workspace-section-label">WORKSPACE</div>
        <nav className="workspace-nav" aria-label="Workspace">
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/"
            end
          >
            <House aria-hidden="true" size={17} />
            <span>Overview</span>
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
            <span>History</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/signals"
          >
            <Activity aria-hidden="true" size={17} />
            <span>Signals</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/data-explorer"
          >
            <Database aria-hidden="true" size={17} />
            <span>Data Explorer</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
            to="/ml-engine"
          >
            <BrainCircuit aria-hidden="true" size={17} />
            <span>ML Engine</span>
          </NavLink>
        </nav>

        <div className="workspace-sidebar-footer">
          <span className="workspace-footer-mark"><Scale aria-hidden="true" size={16} /></span>
          <span>
            <strong>CodeCourt</strong>
            <span>Contribution intelligence</span>
          </span>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <strong>{pageName}</strong>
          </div>
          <div className="workspace-status">
            <span className="status-dot" />
            Public repository analysis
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

import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useSearchParams } from "react-router-dom";
import DataExplorerPage from "./pages/DataExplorerPage";
import HistoryPage from "./pages/HistoryPage";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import MLEnginePage from "./pages/MLEnginePage";
import OverviewPage from "./pages/OverviewPage";
import PersonalAnalysisPage from "./pages/PersonalAnalysisPage";
import SignalsPage from "./pages/SignalsPage";
import StudioPage from "./pages/StudioPage";
import { HelpPage, ProfilePage, ReportsPage, SettingsPage } from "./pages/WorkspacePages";
import WorkspaceLayout from "./components/WorkspaceLayout";
import { getPreviewUser, getWorkspaceSettings } from "./services/workspaceStorage";
import "./App.css";

function ProtectedWorkspace() {
  const location = useLocation();
  if (!getPreviewUser()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

function DashboardRoute() {
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();
  if (searchParams.has("analysis")) {
    return <Navigate to={query ? `/analyze?${query}` : "/analyze"} replace />;
  }
  return <OverviewPage />;
}

function App() {
  useEffect(() => {
    document.documentElement.dataset.theme = getWorkspaceSettings().theme;
  }, []);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<LoginPage signUp />} />
      <Route element={<ProtectedWorkspace />}>
        <Route element={<WorkspaceLayout />}>
          <Route path="/dashboard" element={<DashboardRoute />} />
          <Route path="/analyze" element={<StudioPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/signals" element={<SignalsPage />} />
          <Route path="/data-explorer" element={<DataExplorerPage />} />
          <Route path="/ml-engine" element={<MLEnginePage />} />
          <Route path="/personal-analysis/:analysisId" element={<PersonalAnalysisPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

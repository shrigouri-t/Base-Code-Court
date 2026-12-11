import { useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useSearchParams } from "react-router-dom";
import { getCurrentUser } from "./services/api";
import DataExplorerPage from "./pages/DataExplorerPage";
import HistoryPage from "./pages/HistoryPage";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import MLEnginePage from "./pages/MLEnginePage";
import ModelFeaturesPage from "./pages/ModelFeaturesPage";
import OverviewPage from "./pages/OverviewPage";
import PersonalAnalysisPage from "./pages/PersonalAnalysisPage";
import SignalsPage from "./pages/SignalsPage";
import StudioPage from "./pages/StudioPage";
import { HelpPage, ProfilePage, ReportsPage, SettingsPage } from "./pages/WorkspacePages";
import WorkspaceLayout from "./components/WorkspaceLayout";
import {
  clearPreviewUser,
  getWorkspaceSettings,
  savePreviewUser,
} from "./services/workspaceStorage";
import "./App.css";

function ProtectedWorkspace() {
  const location = useLocation();
  const [authState, setAuthState] = useState("checking");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (!active) return;
        savePreviewUser(user);
        setAuthState("authenticated");
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          clearPreviewUser();
          setAuthState("unauthenticated");
        } else {
          setAuthState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [retry]);

  if (authState === "checking") {
    return <main className="auth-check-state" role="status">Checking your sign-in…</main>;
  }
  if (authState === "error") {
    return (
      <main className="auth-check-state" role="alert">
        <p>Could not verify your sign-in. Check that the backend is running, then try again.</p>
        <button type="button" className="public-primary-button" onClick={() => {
          setAuthState("checking");
          setRetry((value) => value + 1);
        }}>
          Try again
        </button>
      </main>
    );
  }
  if (authState === "unauthenticated") {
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
          <Route path="/model-features" element={<ModelFeaturesPage />} />
          <Route path="/model-features/:featureId" element={<ModelFeaturesPage />} />
          <Route path="/personal-analysis/:analysisId" element={<PersonalAnalysisPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

import { Navigate, Route, Routes, useSearchParams } from "react-router-dom";
import DataExplorerPage from "./pages/DataExplorerPage";
import HistoryPage from "./pages/HistoryPage";
import MLEnginePage from "./pages/MLEnginePage";
import OverviewPage from "./pages/OverviewPage";
import PersonalAnalysisPage from "./pages/PersonalAnalysisPage";
import SignalsPage from "./pages/SignalsPage";
import StudioPage from "./pages/StudioPage";
import WorkspaceLayout from "./components/WorkspaceLayout";
import "./App.css";

function HomeRoute() {
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();

  if (searchParams.has("analysis")) {
    return <Navigate to={query ? `/analyze?${query}` : "/analyze"} replace />;
  }

  return <OverviewPage />;
}

function App() {
  return (
    <Routes>
      <Route element={<WorkspaceLayout />}>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/analyze" element={<StudioPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/signals" element={<SignalsPage />} />
        <Route path="/data-explorer" element={<DataExplorerPage />} />
        <Route path="/ml-engine" element={<MLEnginePage />} />
        <Route path="/personal-analysis/:analysisId" element={<PersonalAnalysisPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

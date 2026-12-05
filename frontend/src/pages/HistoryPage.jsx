import { useEffect, useState } from "react";
import { ArrowUpRight, Clock3, FolderGit2 } from "lucide-react";
import { Link } from "react-router-dom";
import { getAnalysisHistory, getErrorMessage } from "../services/api";

function formatDate(value) {
  if (!value) return "Recently created";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently created";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getRepositoryName(item) {
  return item.params?.repo_url
    || item.params?.github_repo
    || item.params?.repo
    || `Analysis ${item.analysis_id.slice(0, 8)}`;
}

function HistoryPage() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getAnalysisHistory()
      .then((items) => {
        if (active) setAnalyses(items);
      })
      .catch((loadError) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="main-content history-content">
      <section className="history-page-heading">
        <div>
          <span className="eyebrow"><Clock3 aria-hidden="true" size={14} /> YOUR WORKSPACE</span>
          <h1>Analysis history</h1>
          <p>Revisit recent repository reports and continue where you left off.</p>
        </div>
        <Link className="primary-button history-new-analysis" to="/analyze">
          <FolderGit2 aria-hidden="true" size={15} />
          New analysis
        </Link>
      </section>

      <section className="panel history-page-panel" aria-live="polite">
        <div className="history-page-panel-heading">
          <div>
            <h2>Recent analyses</h2>
            <p>Your latest repository reports</p>
          </div>
          {!loading && !error && (
            <span className="history-count">{analyses.length} {analyses.length === 1 ? "report" : "reports"}</span>
          )}
        </div>

        {loading && (
          <div className="history-page-message">
            <span className="spinner" />
            <span>Loading your analyses…</span>
          </div>
        )}

        {!loading && error && (
          <div className="history-page-message history-page-error" role="alert">
            <p>Could not load analysis history: {error}</p>
          </div>
        )}

        {!loading && !error && analyses.length === 0 && (
          <div className="history-page-empty">
            <span className="history-empty-icon"><FolderGit2 aria-hidden="true" size={21} /></span>
            <h3>No analyses yet</h3>
            <p>Start by analyzing a public GitHub repository. Your recent reports will appear here.</p>
            <Link to="/analyze">Analyze a repository <ArrowUpRight aria-hidden="true" size={14} /></Link>
          </div>
        )}

        {!loading && !error && analyses.length > 0 && (
          <div className="history-page-list">
            {analyses.map((item) => (
              <Link
                className="history-page-item"
                key={item.analysis_id}
                to={`/analyze?analysis=${encodeURIComponent(item.analysis_id)}`}
              >
                <span className="history-page-item-icon"><FolderGit2 aria-hidden="true" size={18} /></span>
                <span className="history-page-item-copy">
                  <strong>{getRepositoryName(item)}</strong>
                  <span>{formatDate(item.created_at)}</span>
                </span>
                <span className={`history-page-item-status ${item.status || "unknown"}`}>
                  <span />
                  {item.status || "Unknown"}
                </span>
                <ArrowUpRight className="history-page-item-arrow" aria-hidden="true" size={16} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default HistoryPage;

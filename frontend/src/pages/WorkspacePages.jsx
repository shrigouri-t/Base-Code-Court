import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  BarChart3,
  Code2,
  CircleHelp,
  Database,
  Download,
  FileText,
  FolderOpen,
  GitBranch,
  HardDrive,
  LogOut,
  Scale,
  Save,
  ShieldAlert,
  Settings2,
  ShieldCheck,
  UsersRound,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage, getReportPdf } from "../services/api";
import {
  clearPreviewUser,
  clearSavedReports,
  getPreviewUser,
  getSavedReports,
  getWorkspaceSettings,
  savePreviewUser,
  saveWorkspaceSettings,
} from "../services/workspaceStorage";
import "../styles/workspace-pages.css";

function initials(name = "") {
  return name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "CC";
}

function PageHeading({ icon: Icon, eyebrow, title, description }) {
  return (
    <header className="account-page-heading">
      <span className="account-heading-icon"><Icon size={19} /></span>
      <div>
        <span className="account-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
  );
}
export function ReportsPage() {
  const [reports] = useState(getSavedReports);
  const [error, setError] = useState("");

  async function downloadAgain(report) {
    setError("");
    try {
      const pdf = await getReportPdf(report.analysisId);
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = report.filename || `codecourt-${report.analysisId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      setError(`Could not download this report: ${getErrorMessage(downloadError)}`);
    }
  }

  return (
    <main className="account-page">
      <PageHeading icon={FileText} eyebrow="YOUR LIBRARY" title="Saved reports" description="Reports you have downloaded from your repository analyses." />
      <section className="account-panel">
        <div className="account-panel-heading"><div><h2>Downloaded reports</h2><p>Report history is kept in this browser. PDF files are saved in your device's Downloads folder.</p></div><span className="account-count">{reports.length} saved</span></div>
        {error && <p className="account-alert" role="alert">{error}</p>}
        {!reports.length ? (
          <div className="account-empty"><span><FolderOpen size={22} /></span><h3>No saved reports yet</h3><p>Run a repository analysis, then select “Download PDF” to keep a report here.</p><Link to="/analyze">Analyze a repository <ArrowUpRight size={14} /></Link></div>
        ) : (
          <div className="saved-report-list">
            {reports.map((report) => (
              <article className="saved-report-row" key={report.analysisId}>
                <span className="saved-report-icon"><FileText size={18} /></span>
                <span className="saved-report-copy"><strong>{report.repository || "Repository report"}</strong><small>{report.filename} · Downloaded {new Date(report.downloadedAt).toLocaleDateString()}</small></span>
                <button className="account-outline-button" type="button" onClick={() => downloadAgain(report)}><ArrowDownToLine size={15} /> Download again</button>
              </article>
            ))}
          </div>
        )}
      </section>
      <div className="account-inline-note"><ShieldCheck size={16} /> CodeCourt stores report details only. PDFs themselves remain in your local Downloads folder.</div>
    </main>
  );
}
*** End of File
export function HelpPage() {
  return (
    <main className="account-page">
      <PageHeading icon={CircleHelp} eyebrow="ABOUT & SUPPORT" title="How CodeCourt works" description="A more contextual way to explore contributions in public GitHub repositories." />
      <section className="account-panel help-intro-panel">
        <span className="account-panel-kicker">THE PROJECT</span>
        <h2>Contribution is more than activity volume.</h2>
        <p>CodeCourt gathers repository history and available GitHub activity, then combines six signals to help teams explore contributions with more context. Results are designed to support thoughtful human review—not to make decisions about people on their own.</p>
        <Link className="account-primary-link" to="/signals">Explore the six signals <ArrowUpRight size={15} /></Link>
      </section>
      <section className="help-section" aria-labelledby="help-process-title">
        <div className="help-section-heading">
          <span className="account-eyebrow">THE WORKFLOW</span>
          <h2 id="help-process-title">From repository to review-ready insights.</h2>
          <p>Each analysis follows the same transparent path.</p>
        </div>
        <ol className="help-workflow">
          <li><span>01</span><GitBranch size={18} /><h3>Choose a repository</h3><p>Enter a public GitHub URL or owner/repository name.</p></li>
          <li><span>02</span><Database size={18} /><h3>Collect evidence</h3><p>CodeCourt reads repository history and, when enabled, GitHub activity.</p></li>
          <li><span>03</span><Activity size={18} /><h3>Build contribution signals</h3><p>Available evidence is combined into contributor-level indicators.</p></li>
          <li><span>04</span><BarChart3 size={18} /><h3>Explore the results</h3><p>Review rankings, timelines, ownership, anomaly notes, and reports.</p></li>
        </ol>
      </section>

      <section className="help-section" aria-labelledby="help-signals-title">
        <div className="help-section-heading">
          <span className="account-eyebrow">WHAT IS MEASURED</span>
          <h2 id="help-signals-title">Six views of contribution.</h2>
          <p>Weights are the default model mix. A signal may be unavailable when the repository does not provide enough evidence.</p>
        </div>
        <div className="help-signal-grid">
          <article><span>45%</span><Code2 size={17} /><h3>Work</h3><p>Meaningful code work, adjusted beyond raw lines changed.</p></article>
          <article><span>25%</span><FileText size={17} /><h3>Code survival</h3><p>How much meaningful code remains in the current repository.</p></article>
          <article><span>5%</span><FolderOpen size={17} /><h3>Ownership</h3><p>Surviving code attributed across project directories.</p></article>
          <article><span>12%</span><UsersRound size={17} /><h3>Review activity</h3><p>Reviews and discussion on other contributors’ pull requests.</p></article>
          <article><span>6%</span><CircleHelp size={17} /><h3>Issue activity</h3><p>Issues opened and useful discussion on others’ issues.</p></article>
          <article><span>7%</span><Scale size={17} /><h3>Consistency</h3><p>How meaningful activity is spread across the analyzed weeks.</p></article>
        </div>
        <Link className="account-primary-link help-methodology-link" to="/signals">Read the full methodology <ArrowUpRight size={15} /></Link>
      </section>

      <section className="help-section" aria-labelledby="help-faq-title">
        <div className="help-section-heading">
          <span className="account-eyebrow">GOOD TO KNOW</span>
          <h2 id="help-faq-title">Common questions.</h2>
        </div>
        <div className="help-faq-grid">
          <article><h3>Why might a signal be unavailable?</h3><p>Some measures need sufficient commit history, blame coverage, or GitHub activity. CodeCourt marks these signals unavailable instead of treating missing evidence as zero.</p></article>
          <article><h3>Do scores describe a contributor completely?</h3><p>No. Scores summarize selected repository evidence and should be considered alongside project context and human review.</p></article>
          <article><h3>Where are my reports stored?</h3><p>PDFs are downloaded to your device. The reports page stores a small download-history record in this browser; it does not store the PDF itself.</p></article>
          <article><h3>Is account sign-in connected?</h3><p>Not yet. Login is a local preview profile for this front-end prototype; it is not real authentication and does not sync between devices.</p></article>
        </div>
      </section>

      <div className="help-next-links">
        <Link to="/analyze"><GitBranch size={16} /> Analyze a repository <ArrowUpRight size={14} /></Link>
        <Link to="/reports"><FileText size={16} /> View saved reports <ArrowUpRight size={14} /></Link>
      </div>
    </main>
  );
}

export function ProfilePage() {
  const [user, setUser] = useState(() => getPreviewUser() || { name: "", email: "", avatar: "" });
  const [saved, setSaved] = useState(false);

  function update(field, value) {
    setUser((previous) => ({ ...previous, [field]: value }));
    setSaved(false);
  }

  function handleAvatar(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1024 * 1024) {
      event.target.setCustomValidity("Choose an image smaller than 1 MB.");
      event.target.reportValidity();
      event.target.setCustomValidity("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update("avatar", String(reader.result));
    reader.onerror = () => setSaved(false);
    reader.readAsDataURL(file);
  }

  function handleSave(event) {
    event.preventDefault();
    savePreviewUser(user);
    setSaved(true);
  }

  return (
    <main className="account-page">
      <PageHeading icon={UserRound} eyebrow="YOUR ACCOUNT" title="Profile" description="Manage the basic details shown in your CodeCourt workspace." />
      <section className="account-panel profile-panel">
        <form onSubmit={handleSave}>
          <div className="profile-avatar-row">
            <span className="profile-avatar" aria-label="Profile avatar">
              {user.avatar ? <img src={user.avatar} alt="" /> : initials(user.name || user.email)}
            </span>
            <label className="account-outline-button avatar-upload">Change photo<input type="file" accept="image/*" onChange={handleAvatar} /></label>
            <small>JPG, PNG or GIF · 1 MB max</small>
          </div>
          <div className="profile-form-grid">
            <label className="account-field">Full name<input value={user.name} onChange={(event) => update("name", event.target.value)} required /></label>
            <label className="account-field">Email address<input type="email" value={user.email} onChange={(event) => update("email", event.target.value)} required /></label>
          </div>
          <div className="account-form-footer">
            <span className="account-inline-note"><ShieldCheck size={15} /> Preview profile details are stored on this device.</span>
            <button type="submit" className="account-solid-button"><Save size={15} /> Save changes</button>
          </div>
          {saved && <p className="account-success" role="status">Profile updated.</p>}
        </form>
      </section>
    </main>
  );
}

export function SettingsPage() {
  const [settings, setSettings] = useState(getWorkspaceSettings);
  const [reportCount, setReportCount] = useState(getSavedReports().length);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  function applySettings(nextSettings) {
    setSettings(nextSettings);
    try {
      saveWorkspaceSettings(nextSettings);
      setSaveError("");
    } catch (error) {
      setSaveError(`Could not save your settings: ${error.message}`);
    }
  }

  function update(field, value) {
    applySettings({ ...settings, [field]: value });
  }

  function handleLogout() {
    clearPreviewUser();
    navigate("/", { replace: true });
  }

  function handleClearReports() {
    try {
      clearSavedReports();
      setReportCount(0);
      setMessage("Report history cleared. Downloaded PDF files were not affected.");
    } catch (error) {
      setMessage(`Could not clear report history: ${error.message}`);
    }
  }

  function handleExportData() {
    try {
      const exportData = {
        exportedAt: new Date().toISOString(),
        profile: getPreviewUser(),
        settings,
        savedReports: getSavedReports(),
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `codecourt-workspace-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Workspace data exported. The file includes your local profile, settings, and report history.");
    } catch (error) {
      setMessage(`Could not export workspace data: ${error.message}`);
    }
  }

  function handleResetAnalysisDefaults() {
    applySettings({
      ...settings,
      maxCommits: 300,
      useGithubActivity: true,
      enablePenalties: true,
    });
    setMessage("Analysis defaults restored.");
  }

  return (
    <main className="account-page">
      <PageHeading icon={Settings2} eyebrow="PREFERENCES" title="Settings" description="Configure future analyses, personalize your workspace, and manage local data." />

      <section className="account-panel settings-panel">
        <div className="settings-section-title">
          <div><h2>Analysis defaults</h2><p>Applied when you start a new repository analysis.</p></div>
          <button type="button" className="account-outline-button" onClick={handleResetAnalysisDefaults}>Reset</button>
        </div>
        <div className="settings-row">
          <span className="settings-icon"><GitBranch size={18} /></span>
          <div className="settings-copy"><h2>Commit limit</h2><p>Maximum number of recent commits to inspect. The server may apply a lower cap.</p></div>
          <select aria-label="Commit limit" value={settings.maxCommits} onChange={(event) => update("maxCommits", Number(event.target.value))}>
            <option value={100}>100 commits</option>
            <option value={300}>300 commits</option>
            <option value={500}>500 commits</option>
            <option value={1000}>1,000 commits</option>
          </select>
        </div>
        <div className="settings-row">
          <span className="settings-icon"><Database size={18} /></span>
          <div className="settings-copy"><h2>Include GitHub activity</h2><p>Collect available pull request reviews and issue activity as part of analysis.</p></div>
          <label className="account-switch"><input type="checkbox" checked={settings.useGithubActivity} onChange={(event) => update("useGithubActivity", event.target.checked)} /><span /><span className="sr-only">Include GitHub activity</span></label>
        </div>
        <div className="settings-row">
          <span className="settings-icon"><ShieldAlert size={18} /></span>
          <div className="settings-copy"><h2>Apply anomaly adjustments</h2><p>Include configured scoring adjustments when anomaly checks flag unusual activity.</p></div>
          <label className="account-switch"><input type="checkbox" checked={settings.enablePenalties} onChange={(event) => update("enablePenalties", event.target.checked)} /><span /><span className="sr-only">Apply anomaly adjustments</span></label>
        </div>
      </section>

      <section className="account-panel settings-panel">
        <div className="settings-section-title"><div><h2>Workspace appearance</h2><p>Choose how CodeCourt looks on this device.</p></div></div>
        <div className="settings-row">
          <span className="settings-icon"><Settings2 size={18} /></span>
          <div className="settings-copy"><h2>Theme</h2><p>Light, dark, or follow your system preference.</p></div>
          <select aria-label="Theme" value={settings.theme} onChange={(event) => update("theme", event.target.value)}>
            <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
          </select>
        </div>
      </section>

      <section className="account-panel settings-panel">
        <div className="settings-section-title"><div><h2>Storage &amp; data</h2><p>Manage information saved by this browser.</p></div></div>
        <div className="settings-row">
          <span className="settings-icon"><HardDrive size={18} /></span>
          <div className="settings-copy"><h2>Report history</h2><p>{reportCount} report {reportCount === 1 ? "record" : "records"} saved in this browser. PDFs remain in your Downloads folder.</p></div>
          <button type="button" className="account-outline-button" onClick={handleClearReports} disabled={!reportCount}>Clear history</button>
        </div>
        <div className="settings-row">
          <span className="settings-icon"><Download size={18} /></span>
          <div className="settings-copy"><h2>Export workspace data</h2><p>Download your local profile, preferences, and report-history records as JSON.</p></div>
          <button type="button" className="account-outline-button" onClick={handleExportData}>Export data</button>
        </div>
      </section>

      <section className="account-panel settings-panel">
        <div className="settings-section-title"><div><h2>Account</h2><p>Manage your preview profile or end this local session.</p></div></div>
        <div className="settings-row">
          <span className="settings-icon"><UserRound size={18} /></span>
          <div className="settings-copy"><h2>Profile details</h2><p>Update your display name, email, and profile photo.</p></div>
          <Link className="account-outline-button" to="/profile">Open profile <ArrowUpRight size={13} /></Link>
        </div>
        <div className="settings-row settings-danger-row">
          <span className="settings-icon"><LogOut size={18} /></span>
          <div className="settings-copy"><h2>Sign out</h2><p>End this local preview session on this device.</p></div>
          <button type="button" className="account-outline-button" onClick={handleLogout}>Log out</button>
        </div>
      </section>
      {message && <p className="account-success" role="status">{message}</p>}
      {saveError && <p className="account-alert" role="alert">{saveError}</p>}
      <div className="account-inline-note"><ShieldCheck size={16} /> Preferences are saved in this browser. Authentication is a front-end preview and does not sync to a server.</div>
    </main>
  );
}

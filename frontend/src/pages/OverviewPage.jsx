import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  ChartNoAxesCombined,
  CircleAlert,
  Code2,
  FileText,
  FolderTree,
  GitBranch,
  GitPullRequest,
  Github,
  Layers3,
  Scale,
  ShieldAlert,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";

const signals = [
  { name: "Work", weight: 45, className: "work" },
  { name: "Code survival", weight: 25, className: "survival" },
  { name: "Ownership", weight: 5, className: "ownership" },
  { name: "Review activity", weight: 12, className: "review" },
  { name: "Issue activity", weight: 6, className: "issues" },
  { name: "Consistency", weight: 7, className: "consistency" },
];

const stages = [
  {
    title: "GitHub repository",
    description: "Start with a public repository URL.",
    Icon: Github,
  },
  {
    title: "Data collection",
    description: "Read Git history and available GitHub activity.",
    Icon: GitBranch,
  },
  {
    title: "Feature engineering",
    description: "Turn raw changes and activity into analysis features.",
    Icon: Layers3,
  },
  {
    title: "Six signals",
    description: "Assess work, survival, ownership, reviews, issues, and consistency.",
    Icon: Activity,
  },
  {
    title: "Weighted base score",
    description: "Combine available signals with normalized weights.",
    Icon: Scale,
  },
  {
    title: "ML scoring",
    description: "A Random Forest Regressor predicts contributor scores.",
    Icon: BrainCircuit,
  },
  {
    title: "Contributor insights",
    description: "Explore rankings, individual analysis, and repository patterns.",
    Icon: UsersRound,
  },
];

const outputs = [
  {
    title: "Contributor leaderboard",
    description: "Compare ranked contributors and their scores.",
    Icon: ChartNoAxesCombined,
  },
  {
    title: "Individual analysis",
    description: "Open a contributor's score and feature breakdown.",
    Icon: UsersRound,
  },
  {
    title: "Signal breakdowns",
    description: "See which available signals contributed to the base score.",
    Icon: Activity,
  },
  {
    title: "Anomaly indicators",
    description: "Review rule-based flags for unusual activity patterns.",
    Icon: ShieldAlert,
  },
  {
    title: "Contribution timeline",
    description: "View meaningful contributions over time.",
    Icon: GitBranch,
  },
  {
    title: "Directory ownership",
    description: "Explore surviving code attributed across directories.",
    Icon: FolderTree,
  },
  {
    title: "PDF report",
    description: "View or download the repository analysis report.",
    Icon: FileText,
  },
];

function OverviewPage() {
  return (
    <main className="main-content overview-page">
      <section className="overview-hero">
        <div className="overview-hero-copy">
          <span className="overview-eyebrow">
            <Code2 aria-hidden="true" size={15} />
            GITHUB CONTRIBUTION ANALYSIS
          </span>
          <h1>
            Contributions deserve more than a <span>commit count.</span>
          </h1>
          <p>
            CodeCourt analyzes public GitHub repositories through six
            contribution signals, then turns the evidence into contributor
            scores and useful repository insights.
          </p>
          <div className="overview-hero-actions">
            <Link className="overview-button overview-button-primary" to="/analyze">
              Analyze a Repository
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link className="overview-button overview-button-secondary" to="/signals">
              Explore the Six Signals
              <ArrowUpRight aria-hidden="true" size={15} />
            </Link>
          </div>
          <div className="overview-hero-note">
            <Github aria-hidden="true" size={14} />
            Public repositories · No account connection needed
          </div>
        </div>

        <section className="overview-signal-card" aria-labelledby="overview-signal-card-title">
          <div className="overview-signal-card-heading">
            <span className="overview-card-icon"><Scale aria-hidden="true" size={17} /></span>
            <span>
              <strong id="overview-signal-card-title">Six signals, one picture</strong>
              <small>Default signal weights</small>
            </span>
          </div>
          <div className="overview-weight-bar" aria-hidden="true">
            {signals.map((signal) => (
              <span
                className={`overview-weight-segment ${signal.className}`}
                key={signal.name}
                style={{ width: `${signal.weight}%` }}
              />
            ))}
          </div>
          <div className="overview-signal-list">
            {signals.map((signal) => (
              <div className="overview-signal-item" key={signal.name}>
                <span className={`overview-signal-dot ${signal.className}`} />
                <span>{signal.name}</span>
                <strong>{signal.weight}%</strong>
              </div>
            ))}
          </div>
          <div className="overview-signal-card-foot">
            <span>More context than activity volume alone</span>
            <Activity aria-hidden="true" size={16} />
          </div>
        </section>
        <span className="overview-hero-orbit overview-hero-orbit-one" aria-hidden="true" />
        <span className="overview-hero-orbit overview-hero-orbit-two" aria-hidden="true" />
      </section>

      <section className="overview-section overview-context">
        <div className="overview-section-heading">
          <span className="overview-kicker">WHY CODECOURT</span>
          <h2>Contribution is more than activity volume.</h2>
          <p>Counts are easy to see. The work behind them takes more context.</p>
        </div>
        <div className="overview-context-grid">
          <article className="overview-context-card overview-problem-card">
            <span className="overview-context-icon"><CircleAlert aria-hidden="true" size={19} /></span>
            <span className="overview-card-label">THE PROBLEM</span>
            <h3>Raw totals can miss the bigger picture.</h3>
            <p>
              Commit counts and lines changed describe activity, but alone they
              may not show meaningful work, code that remains, ownership,
              collaboration, or consistency.
            </p>
          </article>
          <article className="overview-context-card overview-solution-card">
            <span className="overview-context-icon"><Layers3 aria-hidden="true" size={19} /></span>
            <span className="overview-card-label">THE APPROACH</span>
            <h3>Bring multiple kinds of evidence together.</h3>
            <p>
              CodeCourt combines repository analysis, six contribution
              signals, rule-based anomaly indicators, and a machine-learning
              scoring stage to create a richer view of contributions.
            </p>
          </article>
        </div>
        <div className="overview-principle">
          <span className="overview-principle-mark"><Scale aria-hidden="true" size={18} /></span>
          <p>
            Scores are evidence to support human review—not a complete measure
            of a person or the quality of their work.
          </p>
          <Link to="/signals">
            See what each signal means
            <ArrowUpRight aria-hidden="true" size={14} />
          </Link>
        </div>
      </section>

      <section className="overview-section overview-process" aria-labelledby="overview-process-title">
        <div className="overview-section-heading overview-process-heading">
          <div>
            <span className="overview-kicker">FROM REPOSITORY TO REPORT</span>
            <h2 id="overview-process-title">How CodeCourt works</h2>
            <p>Follow the analysis from a repository URL to contributor insights.</p>
          </div>
          <span className="overview-process-badge">
            <GitPullRequest aria-hidden="true" size={15} />
            7 stages
          </span>
        </div>
        <ol className="overview-pipeline">
          {stages.map(({ title, description, Icon }, index) => (
            <li className="overview-pipeline-step" key={title}>
              <div className="overview-pipeline-top">
                <span className="overview-step-number">{String(index + 1).padStart(2, "0")}</span>
                <Icon aria-hidden="true" size={18} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="overview-section overview-outputs" aria-labelledby="overview-outputs-title">
        <div className="overview-section-heading">
          <span className="overview-kicker">WHAT YOU GET</span>
          <h2 id="overview-outputs-title">Insights you can explore and share.</h2>
          <p>Each output is available in the repository analysis experience.</p>
        </div>
        <div className="overview-output-grid">
          {outputs.map(({ title, description, Icon }) => (
            <article className="overview-output-card" key={title}>
              <span className="overview-output-icon"><Icon aria-hidden="true" size={18} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="overview-final-cta">
        <div>
          <span className="overview-kicker">READY TO EXPLORE?</span>
          <h2>Start with a public GitHub repository.</h2>
          <p>See the project’s analysis flow and outputs for yourself.</p>
        </div>
        <Link className="overview-button overview-button-primary" to="/analyze">
          Analyze a Repository
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </section>
    </main>
  );
}

export default OverviewPage;

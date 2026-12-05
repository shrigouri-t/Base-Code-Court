import { useState } from "react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  CircleHelp,
  Code2,
  FileCode2,
  FolderOpen,
  GitPullRequest,
  Info,
  MessageSquare,
} from "lucide-react";

const signals = [
  {
    id: "work",
    name: "Work",
    Icon: Code2,
    weight: 45,
    summary: "Meaningful work contributed, adjusted for more than raw line count.",
    measures: "The amount of substantive, non-trivial code work a contributor adds compared with others in the same repository.",
    calculation: "Meaningful credited additions are adjusted using code structure, language weighting, refactoring credit, and quality signals, then scaled against the repository's contributors.",
    availability: "Available when repository commits can be analyzed. Some quality adjustments may use a neutral fallback when there is too little evidence.",
    visualLabel: "Meaningful code changes are measured, adjusted, and compared across contributors.",
    illustration: "work",
  },
  {
    id: "survival",
    name: "Code survival",
    Icon: FileCode2,
    weight: 25,
    summary: "How much meaningful code added by someone is still present now.",
    measures: "The share of a contributor's meaningful additions that remain in the repository's current snapshot.",
    calculation: "CodeCourt uses Git blame to attribute current meaningful lines to their original commits, then compares them with meaningful additions over the analyzed history.",
    availability: "Requires enough blame coverage and attributable meaningful additions. Low repository coverage can make this signal unavailable rather than misleading.",
    visualLabel: "A sample of added lines is compared with the lines still present in the current repository.",
    illustration: "survival",
  },
  {
    id: "ownership",
    name: "Ownership",
    Icon: FolderOpen,
    weight: 5,
    summary: "How much meaningful code from a contributor remains in the project.",
    measures: "The contributor's surviving meaningful lines, scaled relative to the contributor with the most surviving lines.",
    calculation: "Current meaningful lines are attributed to authors with Git blame. The directory breakdown shows where those surviving lines live; ownership is not simply the number of files touched.",
    availability: "Uses the same Git blame coverage as code survival, so it can be unavailable when the repository snapshot cannot be attributed reliably.",
    visualLabel: "Current code is attributed to contributors across project directories.",
    illustration: "ownership",
  },
  {
    id: "review",
    name: "Review activity",
    Icon: GitPullRequest,
    weight: 12,
    summary: "Reviewing and discussing pull requests opened by other contributors.",
    measures: "Pull requests reviewed, submitted reviews, inline comments, and pull-request discussion comments.",
    calculation: "Review actions are credited to mapped contributors, excluding self-review and bot activity. Actions on a single pull request have diminishing caps so comment volume alone does not dominate.",
    availability: "Requires enough pull-request history and review activity to score. GitHub collection limits or incomplete data can reduce availability.",
    visualLabel: "Reviews and useful discussion on teammates' pull requests contribute to this signal.",
    illustration: "review",
  },
  {
    id: "issues",
    name: "Issue activity",
    Icon: CircleHelp,
    weight: 6,
    summary: "Opening issues and helping move other people's issues forward.",
    measures: "Issues opened and comments made on issues opened by other contributors.",
    calculation: "Issue creation receives credit; discussion on another person's issue also counts, with a cap per issue to keep repeated comments from overwhelming the signal.",
    availability: "Requires enough issue history and recorded issue activity. Pull requests are not counted as issues for this signal.",
    visualLabel: "Opening an issue and contributing to someone else's issue discussion both count.",
    illustration: "issues",
  },
  {
    id: "consistency",
    name: "Consistency",
    Icon: CalendarDays,
    weight: 7,
    summary: "How activity is spread across the analyzed weeks, not just how much there is.",
    measures: "The share of repository weeks with meaningful activity and whether additions are concentrated in one unusually large week.",
    calculation: "The score combines active-week coverage with a measure that rewards work spread across the analyzed period. Merge commits, bots, and trivial commits are excluded.",
    availability: "Requires at least three weeks of repository history with eligible commits.",
    visualLabel: "Weekly activity spread across a longer period is compared with activity concentrated in one week.",
    illustration: "consistency",
  },
];

function WorkIllustration() {
  return (
    <div className="signal-flow">
      <div className="signal-flow-step">
        <span className="signal-flow-number">01</span>
        <strong>Meaningful changes</strong>
        <small>Trivial noise is filtered</small>
      </div>
      <ArrowRight className="signal-flow-arrow" aria-hidden="true" size={18} />
      <div className="signal-flow-step">
        <span className="signal-flow-number">02</span>
        <strong>Work adjustments</strong>
        <small>Structure, language, refactoring</small>
      </div>
      <ArrowRight className="signal-flow-arrow" aria-hidden="true" size={18} />
      <div className="signal-flow-step signal-flow-step-result">
        <span className="signal-flow-number">03</span>
        <strong>Relative work</strong>
        <small>Compared within this repo</small>
      </div>
    </div>
  );
}

function SurvivalIllustration() {
  return (
    <div className="signal-line-comparison">
      <div className="signal-line-group">
        <strong>Meaningful lines added</strong>
        <div className="signal-code-lines" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span className={`signal-code-line${index > 5 ? " removed" : " kept"}`} key={index} />
          ))}
        </div>
      </div>
      <ArrowRight className="signal-flow-arrow" aria-hidden="true" size={19} />
      <div className="signal-line-group">
        <strong>Still in the repo</strong>
        <div className="signal-code-lines" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <span className="signal-code-line kept" key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

function OwnershipIllustration() {
  const directories = [
    { name: "src/", mine: 66, others: 34 },
    { name: "tests/", mine: 42, others: 58 },
    { name: "docs/", mine: 23, others: 77 },
  ];

  return (
    <div className="signal-directory-chart">
      {directories.map((directory) => (
        <div className="signal-directory-row" key={directory.name}>
          <span>{directory.name}</span>
          <div className="signal-directory-bar" aria-hidden="true">
            <i style={{ width: `${directory.mine}%` }} />
            <i style={{ width: `${directory.others}%` }} />
          </div>
        </div>
      ))}
      <div className="signal-legend">
        <span><i className="signal-legend-author" /> Contributor</span>
        <span><i className="signal-legend-others" /> Other contributors</span>
      </div>
    </div>
  );
}

function ReviewIllustration() {
  return (
    <div className="signal-activity-example">
      <div className="signal-activity-item">
        <span className="signal-activity-icon"><GitPullRequest aria-hidden="true" size={17} /></span>
        <span><strong>Pull request #24</strong><small>Opened by another contributor</small></span>
      </div>
      <div className="signal-activity-connector" />
      <div className="signal-activity-actions">
        <span><Check aria-hidden="true" size={13} /> Submitted review</span>
        <span><MessageSquare aria-hidden="true" size={13} /> Inline discussion</span>
      </div>
    </div>
  );
}

function IssuesIllustration() {
  return (
    <div className="signal-issue-example">
      <div className="signal-issue-row">
        <span className="signal-issue-open"><CircleHelp aria-hidden="true" size={16} /></span>
        <span><strong>Open a useful issue</strong><small>Issue created</small></span>
        <span className="signal-issue-credit">Counts</span>
      </div>
      <div className="signal-issue-row">
        <span className="signal-issue-comment"><MessageSquare aria-hidden="true" size={16} /></span>
        <span><strong>Help on another issue</strong><small>Join the discussion</small></span>
        <span className="signal-issue-credit">Counts</span>
      </div>
    </div>
  );
}

function ConsistencyIllustration() {
  const weeks = [
    { label: "W1", height: 36 },
    { label: "W2", height: 59 },
    { label: "W3", height: 46 },
    { label: "W4", height: 72 },
    { label: "W5", height: 51 },
    { label: "W6", height: 66 },
  ];

  return (
    <div className="signal-week-chart">
      <div className="signal-week-bars" aria-hidden="true">
        {weeks.map((week) => (
          <span className="signal-week-column" key={week.label}>
            <i style={{ height: `${week.height}%` }} />
            <small>{week.label}</small>
          </span>
        ))}
      </div>
      <div className="signal-week-caption">
        <span className="signal-week-indicator" />
        Meaningful activity across the analyzed period
      </div>
    </div>
  );
}

function SignalIllustration({ signal }) {
  let illustration;
  switch (signal.illustration) {
    case "work":
      illustration = <WorkIllustration />;
      break;
    case "survival":
      illustration = <SurvivalIllustration />;
      break;
    case "ownership":
      illustration = <OwnershipIllustration />;
      break;
    case "review":
      illustration = <ReviewIllustration />;
      break;
    case "issues":
      illustration = <IssuesIllustration />;
      break;
    case "consistency":
      illustration = <ConsistencyIllustration />;
      break;
    default:
      return null;
  }

  return (
    <div className="signal-visual" role="img" aria-label={signal.visualLabel}>
      <span className="signal-visual-caption">Illustrative example</span>
      {illustration}
    </div>
  );
}

function SignalsPage() {
  const [selectedId, setSelectedId] = useState(signals[0].id);
  const selected = signals.find((signal) => signal.id === selectedId) || signals[0];
  const SelectedIcon = selected.Icon;

  return (
    <main className="main-content signals-content">
      <section className="signals-page-heading">
        <span className="eyebrow"><Activity aria-hidden="true" size={14} /> HOW CODECOURT SCORES</span>
        <h1>Six signals. A fuller picture.</h1>
        <p>
          Each signal looks at a different kind of contribution. Select one to see what it measures,
          how it works, and when it may not be available.
        </p>
      </section>

      <div className="signals-workbench">
        <section className="panel signal-selector" aria-label="Choose a contribution signal">
          <h2>Contribution signals</h2>
          <p className="signal-selector-hint">Choose a signal to explore</p>
          <div className="signal-selector-list">
            {signals.map(({ id, name, Icon, summary, weight }) => (
              <button
                type="button"
                className={`signal-selector-button${selectedId === id ? " selected" : ""}`}
                key={id}
                onClick={() => setSelectedId(id)}
                aria-pressed={selectedId === id}
                aria-controls="signal-explanation"
              >
                <span className="signal-selector-icon"><Icon aria-hidden="true" size={17} /></span>
                <span className="signal-selector-copy">
                  <strong>{name}</strong>
                  <small>{summary}</small>
                </span>
                <span className="signal-selector-weight">{weight}%</span>
              </button>
            ))}
          </div>
          <p className="signal-weight-note">
            Default weights are shown. If a signal is unavailable, the remaining weights are
            normalized across the signals that can be scored.
          </p>
        </section>

        <article className="panel signal-detail" id="signal-explanation" aria-live="polite">
          <header className="signal-detail-heading">
            <span className="signal-detail-icon"><SelectedIcon aria-hidden="true" size={20} /></span>
            <div>
              <span className="signal-detail-eyebrow">SIGNAL EXPLANATION</span>
              <h2>{selected.name}</h2>
            </div>
            <span className="signal-detail-weight">{selected.weight}% <small>default weight</small></span>
          </header>

          <p className="signal-detail-summary">{selected.measures}</p>
          <SignalIllustration signal={selected} />

          <div className="signal-explanation-grid">
            <section>
              <h3>How it works</h3>
              <p>{selected.calculation}</p>
            </section>
            <section>
              <h3>When it is available</h3>
              <p>{selected.availability}</p>
            </section>
          </div>

          <div className="signal-fairness-note">
            <Info aria-hidden="true" size={16} />
            <p>
              Signals are evidence to support human review, not a complete measure of a person&apos;s
              value or the quality of their work.
            </p>
          </div>
        </article>
      </div>
    </main>
  );
}

export default SignalsPage;

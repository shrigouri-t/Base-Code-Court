import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  CircleHelp,
  Code2,
  Database,
  FileCode2,
  Filter,
  Fingerprint,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  Github,
  Info,
  Layers3,
  MessageSquare,
  Scale,
  Shield,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";

const sources = [
  {
    title: "Repository metadata",
    category: "GitHub REST API",
    description: "Identifies and validates the repository, and supplies the URL used for local cloning.",
    endpoint: "GET /repos/{owner}/{repo}",
    Icon: Database,
    fields: [
      ["full_name", "Repository identity and report metadata."],
      ["default_branch", "Stored with repository metadata; not a score feature."],
      ["size", "Returned as size_kb and checked against the repository-size limit."],
      ["clone_url", "Used to clone or update the local Git repository."],
      ["private", "Private repositories are rejected."],
      ["description, archived, stargazers_count", "Retrieved metadata, not contributor-score inputs."],
    ],
    note: "Metadata supports repository identification, validation, and processing. The returned metadata fields are not contributor scoring features.",
  },
  {
    title: "Git commit history",
    category: "Local Git + PyDriller",
    description: "The repository is cloned locally; commit history and file diffs are analyzed from that clone.",
    endpoint: "git clone / fetch / pull · PyDriller traversal",
    Icon: GitCommitHorizontal,
    fields: [
      ["Commit", "Hash, author name, author email, author date, and merge status."],
      ["Modified files", "File paths, change types, and parsed additions/deletions."],
      ["Diff and source", "Diff hunks and available before/after source are read locally."],
      ["GitHub account", "The REST /commits lookup can map a commit email to a GitHub login when available."],
    ],
    note: "Source files are inspected from the local clone—not fetched file-by-file through GitHub's Contents API.",
  },
  {
    title: "Pull request activity",
    category: "GitHub REST API",
    description: "PR authorship provides context for collaboration and review activity.",
    endpoint: "GET /repos/{owner}/{repo}/pulls?state=all",
    Icon: GitPullRequest,
    fields: [
      ["number, created_at", "PR identifier and creation time."],
      ["user.login, user.type", "Author login and account type; bot authors can be identified."],
      ["merged_at", "Its presence is reduced to a merged boolean; the timestamp itself is not retained."],
      ["Collection order", "Requested newest-created first, then capped by the PR limit."],
    ],
    note: "PR authors are also used to distinguish PR discussion from ordinary issue comments.",
  },
  {
    title: "Reviews and comments",
    category: "GitHub REST API",
    description: "Reviewer and commenter identities, event types, and PR/issue numbers support collaboration activity.",
    endpoint: "pulls/{number}/reviews · pulls/comments · issues/comments",
    Icon: MessageSquare,
    fields: [
      ["Submitted reviews", "PR number, reviewer login, and review state; PENDING reviews are skipped."],
      ["Inline review comments", "Comment author and PR number parsed from pull_request_url."],
      ["Discussion comments", "Comment author and PR/issue number parsed from issue_url."],
      ["Comment text and review time", "Not used as score inputs; submitted review timestamps are not retained."],
    ],
    note: "Submitted per-PR review requests are skipped unless GITHUB_TOKEN is configured. Inline and discussion comments use separate endpoints.",
  },
  {
    title: "Issue activity",
    category: "GitHub REST API",
    description: "Ordinary issue creation and discussion can contribute to issue-activity analysis.",
    endpoint: "GET /repos/{owner}/{repo}/issues?state=all",
    Icon: CircleHelp,
    fields: [
      ["number, created_at", "Issue identifier and creation time."],
      ["user.login, user.type", "Issue author identity and account type."],
      ["Issue comments", "Comment author and issue number from the shared issues/comments endpoint."],
      ["Pull request records", "Items containing pull_request are excluded from ordinary issues."],
    ],
    note: "Comments on another contributor's ordinary issue can contribute to issue activity. PR conversation comments are routed to PR activity instead.",
  },
];

const collectionSteps = [
  {
    title: "Repository URL",
    description: "A visitor submits a public GitHub URL or owner/repository.",
    Icon: Github,
  },
  {
    title: "Validate request",
    description: "The backend parses the repository reference and rejects private or oversized repositories.",
    Icon: Shield,
  },
  {
    title: "Metadata + HEAD",
    description: "REST metadata and remote Git HEAD are checked before work is queued.",
    Icon: Database,
  },
  {
    title: "Clone or update",
    description: "Git clones the repository or fetches and fast-forwards its local cache.",
    Icon: GitBranch,
  },
  {
    title: "Inspect history",
    description: "PyDriller traverses the selected commit window and reads local file diffs.",
    Icon: GitCommitHorizontal,
  },
  {
    title: "Collect activity",
    description: "REST endpoints retrieve available PR, review, issue, and comment activity.",
    Icon: Activity,
  },
  {
    title: "Map identities",
    description: "Commit email-to-login matches connect GitHub activity to commit authors where possible.",
    Icon: Fingerprint,
  },
  {
    title: "Build features",
    description: "Filtered Git and API data becomes contributor-level analysis features.",
    Icon: Layers3,
  },
];

const transformationSteps = [
  {
    title: "Raw inputs",
    description: "Local commits, file diffs, and available REST activity.",
    Icon: Database,
  },
  {
    title: "Filter noise",
    description: "Exclude non-scoring commits and ignored file paths; remove matched formatting churn.",
    Icon: Filter,
  },
  {
    title: "Resolve identities",
    description: "Group by normalized email, falling back to normalized author name.",
    Icon: Fingerprint,
  },
  {
    title: "Analyze code",
    description: "Classify meaningful lines; inspect AST structure and function metrics where supported.",
    Icon: Code2,
  },
  {
    title: "Useful features",
    description: "Aggregate work, collaboration, timing, survival, and directory ownership evidence.",
    Icon: BrainCircuit,
  },
];

const collectionLimits = [
  {
    value: "100",
    unit: "items per page",
    description: "GitHub list requests set per_page=100; standard pagination is capped at 10 pages by default.",
    Icon: Database,
  },
  {
    value: "300",
    unit: "pull requests",
    description: "PR collection is capped at 300 and requested newest-created first.",
    Icon: GitPullRequest,
  },
  {
    value: "500",
    unit: "issues",
    description: "Ordinary issue records are capped at 500; PR-shaped issue records are excluded.",
    Icon: CircleHelp,
  },
  {
    value: "100",
    unit: "PRs for reviews",
    description: "Submitted-review requests are made for at most 100 collected PRs and require GITHUB_TOKEN.",
    Icon: MessageSquare,
  },
  {
    value: "5k → 20k",
    unit: "selected commits",
    description: "The default is 5,000 commits; the API request limit is capped at 20,000. Date bounds can narrow the window.",
    Icon: GitCommitHorizontal,
  },
  {
    value: "500 files",
    unit: "for Git blame",
    description: "Blame skips source files over 300,000 bytes and selects at most 500 eligible files; coverage below 85% is partial.",
    Icon: FileCode2,
  },
  {
    value: "500 MB",
    unit: "repository-size limit",
    description: "Repositories above the configured size limit are rejected. A file diff with over 5,000 added lines is skipped.",
    Icon: Scale,
  },
  {
    value: "Partial",
    unit: "collection is possible",
    description: "If an activity request fails, collection can stop early and return the activity gathered so far.",
    Icon: CircleAlert,
  },
];

const dataConnections = [
  {
    title: "Git commits and diffs",
    result: "Work and code-change features",
    description: "Meaningful additions and code structure help characterize work; commit patterns also inform anomaly rules.",
    Icon: GitCommitHorizontal,
  },
  {
    title: "Git blame at repository HEAD",
    result: "Code Survival and Ownership",
    description: "Current meaningful lines attributed to selected authors support survival and directory ownership estimates.",
    Icon: GitMerge,
  },
  {
    title: "PRs, reviews, and comments",
    result: "Review Activity",
    description: "Mapped reviewers and comment events describe review and PR-discussion activity.",
    Icon: GitPullRequest,
  },
  {
    title: "Issues and issue comments",
    result: "Issue Activity",
    description: "Issue authorship and mapped comments on another author's issue form issue-activity features.",
    Icon: CircleHelp,
  },
  {
    title: "Commit timestamps",
    result: "Consistency and timing patterns",
    description: "Authored dates support weekly activity analysis and time-based anomaly checks.",
    Icon: CalendarDays,
  },
  {
    title: "Repository-wide patterns",
    result: "Rule-based anomaly indicators",
    description: "Contribution timing, triviality, concentration, and survival are compared using explicit rules.",
    Icon: Activity,
  },
];

function DataSourceCard({ source }) {
  const { title, category, description, endpoint, fields, note, Icon } = source;

  return (
    <details className="data-source-card">
      <summary className="data-source-summary">
        <span className="data-source-icon"><Icon aria-hidden="true" size={19} /></span>
        <span className="data-source-summary-copy">
          <span className="data-source-category">{category}</span>
          <strong>{title}</strong>
          <span>{description}</span>
        </span>
        <ChevronDown className="data-source-chevron" aria-hidden="true" size={17} />
      </summary>
      <div className="data-source-details">
        <div className="data-source-endpoint">
          <span>COLLECTION SOURCE</span>
          <code>{endpoint}</code>
        </div>
        <ul className="data-source-fields">
          {fields.map(([name, detail]) => (
            <li key={name}>
              <code>{name}</code>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
        <p className="data-source-note"><Info aria-hidden="true" size={15} />{note}</p>
      </div>
    </details>
  );
}

function DataExplorerPage() {
  return (
    <main className="main-content data-explorer">
      <section className="data-explorer-hero">
        <div className="data-explorer-hero-copy">
          <span className="data-explorer-eyebrow">
            <Database aria-hidden="true" size={15} />
            DATA COLLECTION EXPLORER
          </span>
          <h1>From a GitHub repository to useful contribution evidence.</h1>
          <p>
            CodeCourt combines GitHub REST API activity with a local clone
            analyzed through Git and PyDriller. Here is what each source
            provides—and how the data is prepared.
          </p>
          <div className="data-explorer-hero-channels">
            <span><Database aria-hidden="true" size={15} /> GitHub REST API</span>
            <span><GitBranch aria-hidden="true" size={15} /> Local Git + PyDriller</span>
          </div>
          <div className="data-explorer-hero-actions">
            <Link className="data-explorer-primary-link" to="/analyze">
              Analyze a repository <ArrowRight aria-hidden="true" size={15} />
            </Link>
            <a className="data-explorer-secondary-link" href="#data-sources">
              Explore data sources
            </a>
          </div>
        </div>
        <div className="data-explorer-hero-visual" aria-hidden="true">
          <div className="data-collector-node data-collector-source">
            <Github size={19} />
            <span>Public repository</span>
          </div>
          <div className="data-collector-branches">
            <span />
            <span />
          </div>
          <div className="data-collector-sources">
            <div className="data-collector-node">
              <Database size={18} />
              <span>REST activity</span>
            </div>
            <div className="data-collector-node">
              <GitBranch size={18} />
              <span>Local history</span>
            </div>
          </div>
          <div className="data-collector-join"><ArrowRight size={17} /></div>
          <div className="data-collector-node data-collector-result">
            <Layers3 size={18} />
            <span>Contributor features</span>
          </div>
          <span className="data-collector-orbit data-collector-orbit-one" />
          <span className="data-collector-orbit data-collector-orbit-two" />
        </div>
      </section>

      <nav className="data-explorer-jump-links" aria-label="On this page">
        <a href="#data-sources">Data sources</a>
        <a href="#collection-flow">Collection flow</a>
        <a href="#feature-processing">Feature processing</a>
        <a href="#collection-limits">Limits</a>
        <a href="#data-uses">What it enables</a>
      </nav>

      <section className="data-explorer-section" id="data-sources" aria-labelledby="data-sources-title">
        <div className="data-explorer-section-heading">
          <span className="data-explorer-kicker">A · INPUT SOURCES</span>
          <h2 id="data-sources-title">What data does CodeCourt collect?</h2>
          <p>Select a source card to see the fields and how CodeCourt uses them.</p>
        </div>
        <div className="data-source-grid">
          {sources.map((source) => <DataSourceCard key={source.title} source={source} />)}
        </div>
        <div className="data-contents-note">
          <span className="data-contents-note-icon"><FileCode2 aria-hidden="true" size={17} /></span>
          <p>
            <strong>Two complementary paths:</strong> REST endpoints provide repository
            metadata and available activity; Git clone and local analysis provide commit
            diffs and source-file context. CodeCourt does not fetch repository source
            files through the GitHub Contents API.
          </p>
        </div>
      </section>

      <section className="data-explorer-section data-collection-section" id="collection-flow" aria-labelledby="collection-flow-title">
        <div className="data-explorer-section-heading data-collection-heading">
          <div>
            <span className="data-explorer-kicker">B · COLLECTION FLOW</span>
            <h2 id="collection-flow-title">How collection happens</h2>
            <p>The request becomes a background analysis; the UI follows its status and later loads the report.</p>
          </div>
          <span className="data-flow-count"><Activity aria-hidden="true" size={15} /> 8 steps</span>
        </div>
        <div className="data-channel-legend">
          <div>
            <span className="data-channel-icon data-channel-rest"><Database aria-hidden="true" size={17} /></span>
            <span><strong>GitHub REST API</strong><small>Metadata, PRs, reviews, issues, comments, login lookup</small></span>
          </div>
          <div>
            <span className="data-channel-icon data-channel-git"><GitBranch aria-hidden="true" size={17} /></span>
            <span><strong>Local Git + PyDriller</strong><small>Clone, commit traversal, file diffs, and HEAD blame</small></span>
          </div>
        </div>
        <ol className="data-pipeline">
          {collectionSteps.map(({ title, description, Icon }, index) => (
            <li className="data-pipeline-step" key={title}>
              <div className="data-pipeline-step-top">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <Icon aria-hidden="true" size={18} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
        <div className="data-api-contract">
          <span className="data-api-contract-icon"><Activity aria-hidden="true" size={16} /></span>
          <p>
            <strong>API boundary:</strong> <code>POST /analyze</code> returns an analysis ID
            and status/results URLs. <code>GET /analyses/{`{analysis_id}`}</code> reports job
            progress; result routes return rankings, anomalies, timeline, and ownership—not
            the raw GitHub API payloads.
          </p>
        </div>
      </section>

      <section className="data-explorer-section" id="feature-processing" aria-labelledby="feature-processing-title">
        <div className="data-explorer-section-heading">
          <span className="data-explorer-kicker">C · FROM RAW DATA TO FEATURES</span>
          <h2 id="feature-processing-title">Filter, map, inspect, then aggregate.</h2>
          <p>These steps reduce noise and organize repository activity before it reaches scoring.</p>
        </div>
        <ol className="data-transform-flow">
          {transformationSteps.map(({ title, description, Icon }, index) => (
            <li className="data-transform-step" key={title}>
              <span className="data-transform-icon"><Icon aria-hidden="true" size={18} /></span>
              <span className="data-transform-number">STEP {index + 1}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
        <details className="data-technical-details">
          <summary>
            <span><Code2 aria-hidden="true" size={16} /> Technical details behind the transformations</span>
            <ChevronDown className="data-source-chevron" aria-hidden="true" size={17} />
          </summary>
          <div className="data-technical-content">
            <ul>
              <li><GitMerge aria-hidden="true" size={15} /><span><strong>Commits and bots:</strong> merge commits are marked and excluded from human contribution aggregation. Commit bot detection uses name/email markers; GitHub activity also checks bot account metadata and bot-style logins.</span></li>
              <li><Filter aria-hidden="true" size={15} /><span><strong>Paths and diffs:</strong> generated/minified, lock, binary/data, vendor, build, and other ignored paths are filtered. Added lines that match deleted lines after whitespace removal are counted as formatting churn rather than new work.</span></li>
              <li><Layers3 aria-hidden="true" size={15} /><span><strong>Meaningful additions:</strong> added lines are heuristically classified as blank, comment, import, punctuation, or meaningful. Only meaningful source additions enter the meaningful-work total; credited additions are capped at 400 per commit.</span></li>
              <li><Fingerprint aria-hidden="true" size={15} /><span><strong>Identity:</strong> author keys use lowercased, trimmed email, falling back to lowercased, trimmed name. GitHub login mapping uses commit email and supported noreply patterns; it does not fuzzy-match names or guarantee alias merging.</span></li>
              <li><GitMerge aria-hidden="true" size={15} /><span><strong>Survival and ownership:</strong> Git blame at HEAD attributes meaningful current source lines to commits and top-level directories. This is an estimate based on selected files and commits, not a complete authorship history.</span></li>
              <li><BrainCircuit aria-hidden="true" size={15} /><span><strong>Code structure:</strong> Tree-Sitter AST metrics are used for supported Python, JavaScript, TypeScript, Rust, Go, Java, and C++ files; otherwise clean non-trivial line counts provide a fallback. Lizard supplies function complexity, size, and parameter metrics where supported.</span></li>
            </ul>
          </div>
        </details>
      </section>

      <section className="data-explorer-section data-limits-section" id="collection-limits" aria-labelledby="collection-limits-title">
        <div className="data-explorer-section-heading">
          <span className="data-explorer-kicker">D · COLLECTION CONSTRAINTS</span>
          <h2 id="collection-limits-title">The analysis is bounded by design.</h2>
          <p>These configured limits mean CodeCourt does not necessarily collect every event or historical commit.</p>
        </div>
        <div className="data-limits-grid">
          {collectionLimits.map(({ value, unit, description, Icon }) => (
            <article className="data-limit-card" key={unit}>
              <span className="data-limit-icon"><Icon aria-hidden="true" size={17} /></span>
              <strong className="data-limit-value">{value}</strong>
              <span className="data-limit-unit">{unit}</span>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className="data-limit-footnotes">
          <p><Info aria-hidden="true" size={15} /> Activity filtering currently applies a <code>since</code> date but not an <code>until</code> date. Submitted reviews have no collected timestamp and PRs are selected by PR creation date.</p>
          <p><CircleAlert aria-hidden="true" size={15} /> API failures can stop later collection steps. Results reflect the data successfully collected within the request limits.</p>
        </div>
      </section>

      <section className="data-explorer-section" id="data-uses" aria-labelledby="data-uses-title">
        <div className="data-explorer-section-heading">
          <span className="data-explorer-kicker">E · WHY THESE SOURCES MATTER</span>
          <h2 id="data-uses-title">Different evidence supports different insights.</h2>
          <p>These are explanatory connections—not one-field-to-score rules.</p>
        </div>
        <div className="data-connection-grid">
          {dataConnections.map(({ title, result, description, Icon }) => (
            <article className="data-connection-card" key={title}>
              <span className="data-connection-icon"><Icon aria-hidden="true" size={18} /></span>
              <h3>{title}</h3>
              <span className="data-connection-arrow"><ArrowRight aria-hidden="true" size={14} /></span>
              <strong>{result}</strong>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className="data-explorer-methodology-note">
          <Scale aria-hidden="true" size={17} />
          <p>
            Detailed signal explanations are on the <Link to="/signals">Six Signals page</Link>.
            The detailed ML scoring methodology will be covered separately; collected fields
            do not directly determine a contributor's final score on their own.
          </p>
        </div>
      </section>

      <footer className="data-explorer-footer">
        <span><UsersRound aria-hidden="true" size={16} /></span>
        <p>Data collection supports analysis, not a complete judgment of a contributor. Review context and limitations alongside the results.</p>
      </footer>
    </main>
  );
}

export default DataExplorerPage;

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  ChevronDown,
  CircleAlert,
  Code2,
  Database,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Github,
  Info,
  Layers3,
  Scale,
  Shield,
} from "lucide-react";
import { Link } from "react-router-dom";

const stages = [
  {
    title: "GitHub repository",
    description: "A public repository is submitted for analysis.",
    Icon: Github,
  },
  {
    title: "Data collection",
    description: "Git history and available GitHub activity are gathered.",
    Icon: Database,
  },
  {
    title: "Feature engineering",
    description: "Repository evidence is filtered and organized by contributor.",
    Icon: Layers3,
  },
  {
    title: "Six signals",
    description: "Work, survival, ownership, reviews, issues, and consistency.",
    Icon: Activity,
  },
  {
    title: "Weighted base score",
    description: "Available signal scores are combined with normalized weights.",
    Icon: Scale,
    emphasis: "base",
  },
  {
    title: "Random Forest",
    description: "An engineered feature vector is used to predict the final score.",
    Icon: BrainCircuit,
    emphasis: "model",
  },
  {
    title: "Final score",
    description: "The normalized prediction is converted to a 0–100 score.",
    Icon: Scale,
    emphasis: "result",
  },
  {
    title: "Contributor insights",
    description: "Leaderboard, signal breakdowns, anomalies, and analysis.",
    Icon: GitPullRequest,
  },
];

const featureGroups = [
  {
    title: "Contribution volume and quality",
    description: "Eligible contribution volume and adjustments from code-quality analysis.",
    features: [
      ["commits_count", "Eligible commits attributed to the contributor."],
      ["lines_added", "Meaningful credited additions, not raw changed-line totals."],
      ["quality_modifier", "Quality adjustment; a neutral value is used when unavailable."],
      ["adjusted_work", "Quality-, language-, and refactoring-adjusted work value."],
    ],
  },
  {
    title: "Code survival and ownership",
    description: "How much meaningful code remains in the current repository snapshot.",
    features: [
      ["surviving_lines", "Meaningful lines attributed to the contributor at repository HEAD."],
      ["survival_rate", "Surviving share of meaningful additions, on a 0–1 scale."],
    ],
  },
  {
    title: "Collaboration and GitHub availability",
    description: "Review and issue activity, plus whether both GitHub signal sources were available.",
    features: [
      ["prs_reviewed", "Collected pull requests reviewed by the contributor."],
      ["issues_handled", "Issues opened plus issue comments attributed to the contributor."],
      ["github_data_available", "1 when both review and issue signals are available; otherwise 0."],
    ],
  },
  {
    title: "Six signal scores",
    description: "The six signal values passed to the model on a 0–100 scale.",
    features: [
      ["work_score", "Work signal score."],
      ["survival_score", "Code Survival signal score."],
      ["ownership_score", "Ownership signal score."],
      ["review_score", "Review Activity signal score."],
      ["issues_score", "Issue Activity signal score."],
      ["consistency_score", "Consistency signal score."],
    ],
  },
  {
    title: "Base score and anomaly features",
    description: "The weighted signal result and rule-based anomaly context.",
    features: [
      ["base_score", "Weighted score from available signals, on a 0–100 scale."],
      ["anomaly_flag", "1 when any anomaly is reported, including informational flags."],
      ["penalty_multiplier", "Warning-penalty multiplier when enabled; otherwise 1.0."],
    ],
  },
];

const anomalyRules = [
  {
    title: "Commit flood",
    detail: "At least 10 commits in a 60-minute window. It is a warning when at least half the commits are trivial; otherwise it is informational.",
  },
  {
    title: "Last-minute burst",
    detail: "At least 60% of the contributor's meaningful lines fall in the final 3 days, with at least 100 lines and a 20-point gap over the team's share. A warning starts at 80%.",
  },
  {
    title: "Trivial contribution inflation",
    detail: "At least 10 commits and a trivial-commit ratio of 60% or higher. This is a warning.",
  },
  {
    title: "Single commit dump",
    detail: "One commit contributes at least 70% of the author's meaningful lines and at least 500 lines. This is informational.",
  },
  {
    title: "Low code survival",
    detail: "Survival below 30% with at least 100 meaningful additions, when blame coverage is complete. This is informational.",
  },
];

const implementationModules = [
  ["app/core/scoring.py", "compute_scores builds the base score, feature rows, final ranking, and inference fallback."],
  ["app/core/ml_scoring.py", "Defines MODEL_FEATURES, validates the loaded artifact, assembles the input frame, and predicts."],
  ["app/core/anomalies.py", "detect_anomalies and build_penalties implement rule-based anomaly checks."],
  ["backend/models/code_court_v1.1.pkl", "Bundled serialized Random Forest artifact; training provenance is not documented."],
];

const orderedFeatures = featureGroups.flatMap((group) => group.features.map(([name]) => name));

function ForestIllustration() {
  return (
    <div className="ml-forest-visual" role="img" aria-label="Conceptual diagram: eighteen engineered inputs flow through multiple decision trees to a normalized prediction">
      <div className="ml-forest-vector">
        <span>ENGINEERED INPUTS</span>
        <strong>18 features</strong>
        <small>one contributor row</small>
      </div>
      <ArrowRight className="ml-forest-arrow" aria-hidden="true" size={18} />
      <div className="ml-forest-middle">
        <span className="ml-forest-label">RANDOM FOREST</span>
        <div className="ml-forest-trees">
          {[0, 1, 2].map((tree) => (
            <div className="ml-forest-tree" key={tree}>
              <GitBranch aria-hidden="true" size={21} />
              <span>Decision tree</span>
            </div>
          ))}
        </div>
        <small>many tree estimates are combined</small>
      </div>
      <ArrowRight className="ml-forest-arrow" aria-hidden="true" size={18} />
      <div className="ml-forest-prediction">
        <BrainCircuit aria-hidden="true" size={20} />
        <span>MODEL OUTPUT</span>
        <strong>0–1</strong>
        <small>normalized prediction</small>
      </div>
      <p className="ml-forest-caption">Conceptual illustration, not a depiction of the artifact&apos;s tree count or a live prediction.</p>
    </div>
  );
}

function FeatureGroup({ group, index }) {
  return (
    <details className="ml-feature-card">
      <summary>
        <span className="ml-feature-card-index">{String(index + 1).padStart(2, "0")}</span>
        <span className="ml-feature-card-copy">
          <strong>{group.title}</strong>
          <small>{group.description}</small>
        </span>
        <span className="ml-feature-card-count">{group.features.length} inputs</span>
        <ChevronDown className="ml-chevron" aria-hidden="true" size={17} />
      </summary>
      <ul className="ml-feature-list">
        {group.features.map(([name, description]) => (
          <li key={name}>
            <code>{name}</code>
            <span>{description}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function MLEnginePage() {
  return (
    <main className="main-content ml-engine">
      <section className="ml-engine-hero">
        <div className="ml-engine-hero-copy">
          <span className="ml-engine-eyebrow"><BrainCircuit aria-hidden="true" size={15} /> ML SCORING ENGINE</span>
          <h1>A weighted foundation. A model-predicted final score.</h1>
          <p>
            CodeCourt first combines its available contribution signals into a
            weighted base score. A Random Forest Regressor then receives that
            score alongside engineered contributor features and predicts the
            final score.
          </p>
          <div className="ml-engine-hero-note">
            <Info aria-hidden="true" size={16} />
            <span>The model predicts the final score; it does not add an adjustment to the base score.</span>
          </div>
          <div className="ml-engine-hero-links">
            <Link to="/model-features">Explore all 18 model features <ArrowRight aria-hidden="true" size={15} /></Link>
            <Link to="/signals">Explore the six signals <ArrowRight aria-hidden="true" size={15} /></Link>
            <Link to="/data-explorer">Explore data collection <ArrowRight aria-hidden="true" size={15} /></Link>
          </div>
        </div>
        <ForestIllustration />
      </section>

      <section className="ml-engine-section" aria-labelledby="ml-pipeline-title">
        <div className="ml-section-heading">
          <span className="ml-engine-kicker">01 · THE COMPLETE PIPELINE</span>
          <h2 id="ml-pipeline-title">From repository activity to contributor insights.</h2>
          <p>The base score and model prediction are separate stages with different roles.</p>
        </div>
        <ol className="ml-pipeline">
          {stages.map(({ title, description, Icon, emphasis }, index) => (
            <li className={`ml-pipeline-stage${emphasis ? ` ml-pipeline-${emphasis}` : ""}`} key={title}>
              <div className="ml-pipeline-stage-top">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <Icon aria-hidden="true" size={18} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              {emphasis === "base" && (
                <span className="ml-pipeline-stage-tag">SIGNAL AGGREGATION</span>
              )}
              {emphasis === "model" && (
                <span className="ml-pipeline-stage-tag">18 ENGINEERED INPUTS</span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="ml-engine-section ml-score-section" aria-labelledby="ml-score-title">
        <div className="ml-section-heading">
          <span className="ml-engine-kicker">02 · HOW THE SCORE IS PRODUCED</span>
          <h2 id="ml-score-title">The base score is an input—not a score adjustment.</h2>
          <p>Unavailable signals are omitted from the base calculation, and the remaining weights are renormalized.</p>
        </div>
        <div className="ml-base-score-card">
          <div className="ml-base-score-icon"><Scale aria-hidden="true" size={20} /></div>
          <div>
            <span className="ml-card-eyebrow">WEIGHTED BASE SCORE · 0–100</span>
            <div className="ml-base-equation">
              <strong>Σ</strong>
              <span>effective signal weight × signal score</span>
              <span className="ml-equation-times">× 100</span>
            </div>
            <p>Default weights: Work 45%, Code Survival 25%, Ownership 5%, Review Activity 12%, Issue Activity 6%, Consistency 7%.</p>
          </div>
          <span className="ml-base-score-output">BASE<br />SCORE</span>
        </div>
        <div className="ml-score-branch-heading">
          <span className="ml-branch-root"><Scale aria-hidden="true" size={17} /> Weighted base score</span>
          <span className="ml-branch-root-line" aria-hidden="true" />
          <span>then one of these paths</span>
        </div>
        <div className="ml-score-branches">
          <details className="ml-score-branch ml-branch-success">
            <summary>
              <span className="ml-branch-pill">INFERENCE SUCCEEDS</span>
              <strong>Model prediction → final score</strong>
              <ChevronDown className="ml-chevron" aria-hidden="true" size={17} />
            </summary>
            <div className="ml-branch-content">
              <ol>
                <li>Build the ordered 18-feature row, including the base score.</li>
                <li>The Random Forest predicts a normalized value from 0 to 1.</li>
                <li>Multiply by 100 and round to two decimal places.</li>
              </ol>
              <p><code>final score = round(prediction × 100, 2)</code></p>
              <strong>The predicted value is the final score. It is not added to the base score.</strong>
            </div>
          </details>
          <details className="ml-score-branch ml-branch-fallback">
            <summary>
              <span className="ml-branch-pill">INFERENCE UNAVAILABLE</span>
              <strong>Weighted base score fallback</strong>
              <ChevronDown className="ml-chevron" aria-hidden="true" size={17} />
            </summary>
            <div className="ml-branch-content">
              <p>If model loading, prediction, validation, or the prediction count fails, CodeCourt logs the inference failure and uses that contributor&apos;s weighted base score directly.</p>
              <p>The result includes a note that the rules-based base score was used; model feature impacts are unavailable for that fallback result.</p>
            </div>
          </details>
        </div>
        <p className="ml-attribution-note">
          <Info aria-hidden="true" size={15} />
          Feature attribution is separate from prediction: if SHAP and the native tree-path explanation both fail, the predicted score is still kept without impacts.
        </p>
      </section>

      <section className="ml-engine-section" aria-labelledby="ml-inputs-title">
        <div className="ml-section-heading">
          <span className="ml-engine-kicker">03 · MODEL INPUTS</span>
          <h2 id="ml-inputs-title">Eighteen features, grouped by the evidence they describe.</h2>
          <p>Expand a category for its exact feature names and meanings.</p>
        </div>
        <div className="ml-feature-groups">
          {featureGroups.map((group, index) => (
            <FeatureGroup group={group} index={index} key={group.title} />
          ))}
        </div>
        <div className="ml-feature-scale-note">
          <Info aria-hidden="true" size={16} />
          <p>
            Signal scores and <code>base_score</code> are passed on a 0–100 scale;
            <code>survival_rate</code> remains a 0–1 ratio. Missing activity inputs
            become zero, while unavailable signals score zero and are excluded from
            the weighted base-score denominator.
          </p>
        </div>
        <details className="ml-feature-order">
          <summary>
            <span><Code2 aria-hidden="true" size={16} /> View the exact model feature order</span>
            <span className="ml-feature-order-count">{orderedFeatures.length} inputs</span>
            <ChevronDown className="ml-chevron" aria-hidden="true" size={17} />
          </summary>
          <ol>
            {orderedFeatures.map((name) => <li key={name}><code>{name}</code></li>)}
          </ol>
          <p>The inference module builds the DataFrame in this order and checks that the serialized artifact exposes the same ordered feature names.</p>
        </details>
      </section>

      <section className="ml-engine-section ml-anomaly-section" aria-labelledby="ml-anomaly-title">
        <div className="ml-section-heading">
          <span className="ml-engine-kicker">04 · ANOMALIES ARE A SEPARATE, RULE-BASED CHECK</span>
          <h2 id="ml-anomaly-title">A flag is a prompt for review—not a verdict.</h2>
          <p>Anomaly detection is deterministic and does not use the Random Forest to decide whether activity is unusual.</p>
        </div>
        <div className="ml-anomaly-intro">
          <span><AlertTriangle aria-hidden="true" size={19} /></span>
          <p>
            CodeCourt checks human, non-merge commit patterns and available code-survival evidence.
            Any reported anomaly can set the model&apos;s <code>anomaly_flag</code>; warning-level
            anomalies may also provide a multiplier feature when penalties are enabled.
          </p>
        </div>
        <div className="ml-anomaly-rules">
          {anomalyRules.map(({ title, detail }, index) => (
            <details className="ml-anomaly-rule" key={title}>
              <summary>
                <span className="ml-anomaly-index">{String(index + 1).padStart(2, "0")}</span>
                <strong>{title}</strong>
                <ChevronDown className="ml-chevron" aria-hidden="true" size={16} />
              </summary>
              <p>{detail}</p>
            </details>
          ))}
        </div>
        <div className="ml-anomaly-model-note">
          <Shield aria-hidden="true" size={17} />
          <p>
            Informational flags do not create a penalty multiplier. Even when a warning produces
            a value below 1.0, that value is passed <strong>into</strong> the model; it is not
            multiplied against the model&apos;s prediction afterward. An anomaly does not prove misconduct.
          </p>
        </div>
      </section>

      <section className="ml-engine-section ml-limitations-section" aria-labelledby="ml-limitations-title">
        <div className="ml-section-heading">
          <span className="ml-engine-kicker">05 · MODEL TRANSPARENCY</span>
          <h2 id="ml-limitations-title">What is known—and what is not yet verified.</h2>
          <p>CodeCourt describes the model it runs without overstating how it was trained or evaluated.</p>
        </div>
        <div className="ml-transparency-grid">
          <article className="ml-transparency-card ml-transparency-known">
            <span><BrainCircuit aria-hidden="true" size={18} /></span>
            <div>
              <strong>Implemented</strong>
              <p>A serialized Random Forest Regressor is bundled as <code>code_court_v1.1.pkl</code>. The loader checks its estimator type and the ordered 18-feature contract.</p>
            </div>
          </article>
          <article className="ml-transparency-card ml-transparency-open">
            <span><CircleAlert aria-hidden="true" size={18} /></span>
            <div>
              <strong>Not verified in this repository</strong>
              <p>A reproducible training script, training dataset, label definitions, evaluation metrics, and verified accuracy were not found.</p>
            </div>
          </article>
        </div>
        <div className="ml-limitations-callout">
          <Info aria-hidden="true" size={17} />
          <p>
            The model&apos;s training provenance and evaluation performance have not been verified,
            so CodeCourt does not claim a particular accuracy or scientific validation. Treat the
            prediction as one part of the analysis and consider it alongside the signals and underlying
            contribution evidence.
          </p>
        </div>
      </section>

      <section className="ml-engine-section ml-links-section" aria-label="Explore related CodeCourt pages">
        <Link className="ml-related-link" to="/signals">
          <span className="ml-related-icon"><Activity aria-hidden="true" size={18} /></span>
          <span><strong>Six Signals Explorer</strong><small>What each contribution signal measures</small></span>
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link className="ml-related-link" to="/data-explorer">
          <span className="ml-related-icon"><Database aria-hidden="true" size={18} /></span>
          <span><strong>Data Collection Explorer</strong><small>Where the repository evidence comes from</small></span>
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </section>

      <details className="ml-implementation-map">
        <summary>
          <span><FileCode2 aria-hidden="true" size={16} /> Implementation map</span>
          <ChevronDown className="ml-chevron" aria-hidden="true" size={17} />
        </summary>
        <ul>
          {implementationModules.map(([path, description]) => (
            <li key={path}><code>{path}</code><span>{description}</span></li>
          ))}
        </ul>
      </details>
    </main>
  );
}

export default MLEnginePage;

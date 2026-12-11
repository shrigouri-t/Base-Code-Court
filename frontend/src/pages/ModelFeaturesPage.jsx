import {
  ArrowLeft,
  ArrowRight,
  Braces,
  ChevronRight,
  Database,
  Info,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getModelFeature, modelFeatures } from "../data/modelFeatures";
import "../styles/model-features.css";

function InlineCodeText({ children }) {
  return children.split(/(`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={`${part}-${index}`}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function FeatureArtwork({ feature, index, large = false }) {
  const Icon = feature.Icon;
  const bars = [34, 54, 42, 75, 58].map((height, barIndex) => (
    <i
      key={barIndex}
      style={{ height: `${Math.min(96, height + ((index + barIndex) % 3) * 8)}%` }}
    />
  ));

  return (
    <div
      className={`model-feature-artwork${large ? " model-feature-artwork-large" : ""}`}
      aria-hidden="true"
    >
      <div className="model-feature-art-orbit" />
      <span className="model-feature-art-icon"><Icon size={large ? 30 : 25} strokeWidth={1.7} /></span>
      <div className="model-feature-art-bars">{bars}</div>
      <span className="model-feature-art-index">INPUT {String(index + 1).padStart(2, "0")}</span>
    </div>
  );
}

function FeatureGallery() {
  return (
    <main className="main-content model-features-page">
      <header className="model-features-heading">
        <span className="model-features-eyebrow"><Braces size={15} aria-hidden="true" /> MODEL INPUT GUIDE</span>
        <h1>18 features, made explainable.</h1>
        <p>
          Explore each input sent to the Random Forest. Open a card to see the exact variables,
          calculation, and whether its source is Git history, GitHub activity, or a derived signal.
        </p>
        <div className="model-features-count"><strong>18</strong><span>ordered model inputs</span></div>
      </header>

      <section className="model-feature-grid" aria-label="Model features">
        {modelFeatures.map((feature, index) => (
          <Link
            className="model-feature-card"
            to={`/model-features/${feature.id}`}
            key={feature.id}
          >
            <FeatureArtwork feature={feature} index={index} />
            <div className="model-feature-card-content">
              <div className="model-feature-card-meta">
                <span>{feature.group}</span>
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>
              <code className="model-feature-key">{feature.id}</code>
              <h2>{feature.name}</h2>
              <p>{feature.summary}</p>
              <span className="model-feature-source"><Database size={13} aria-hidden="true" />{feature.sourceType}</span>
              <span className="model-feature-open">Explore calculation <ChevronRight size={15} aria-hidden="true" /></span>
            </div>
          </Link>
        ))}
      </section>

      <aside className="model-features-note">
        <Info size={17} aria-hidden="true" />
        <p>
          These are engineered model inputs, not 18 independent raw GitHub fields. Some come from
          the cloned Git history, some from GitHub REST API activity, and others are calculated
          from CodeCourt&apos;s contribution signals.
        </p>
      </aside>
    </main>
  );
}

function FeatureDetail({ feature }) {
  const index = modelFeatures.findIndex((item) => item.id === feature.id);
  const previous = modelFeatures[index - 1];
  const next = modelFeatures[index + 1];

  return (
    <main className="main-content model-features-page model-feature-detail-page">
      <Link className="model-feature-back" to="/model-features">
        <ArrowLeft size={16} aria-hidden="true" /> All model features
      </Link>

      <header className="model-feature-detail-hero">
        <FeatureArtwork feature={feature} index={index} large />
        <div className="model-feature-detail-heading">
          <span className="model-features-eyebrow">FEATURE {String(index + 1).padStart(2, "0")} OF 18 · {feature.group.toUpperCase()}</span>
          <code className="model-feature-key">{feature.id}</code>
          <h1>{feature.name}</h1>
          <p>{feature.summary}</p>
          <span className="model-feature-source"><Database size={14} aria-hidden="true" />{feature.sourceType}</span>
        </div>
      </header>

      <div className="model-feature-detail-grid">
        <section className="model-feature-detail-panel">
          <span className="model-feature-detail-kicker">01 · INPUT VARIABLES</span>
          <h2>What the calculation reads</h2>
          <ul className="model-feature-variable-list">
            {feature.variables.map((variable) => (
              <li key={variable}><span className="model-feature-variable-dot" /><span><InlineCodeText>{variable}</InlineCodeText></span></li>
            ))}
          </ul>
        </section>

        <section className="model-feature-detail-panel model-feature-calculation">
          <span className="model-feature-detail-kicker">02 · CALCULATION</span>
          <h2>How CodeCourt derives it</h2>
          <p>{feature.calculation}</p>
          <pre><code>{feature.formula}</code></pre>
        </section>

        <section className="model-feature-detail-panel model-feature-implementation">
          <span className="model-feature-detail-kicker">03 · IMPLEMENTATION</span>
          <h2>Where it lives in the codebase</h2>
          <p>{feature.implementation.split(" · ").map((path) => <code key={path}>{path}</code>)}</p>
        </section>
      </div>

      <aside className="model-features-note model-feature-detail-note">
        <Info size={17} aria-hidden="true" />
        <p>
          GitHub API values are only used where the source is labeled GitHub REST API. Git commit
          metadata, diffs, source code, and blame are read from the cloned repository; signal and
          model features are derived values.
        </p>
      </aside>

      <nav className="model-feature-pagination" aria-label="Browse model features">
        {previous ? (
          <Link to={`/model-features/${previous.id}`}><ArrowLeft size={15} aria-hidden="true" /><span><small>Previous feature</small><strong>{previous.id}</strong></span></Link>
        ) : <span />}
        {next ? (
          <Link to={`/model-features/${next.id}`}><span><small>Next feature</small><strong>{next.id}</strong></span><ArrowRight size={15} aria-hidden="true" /></Link>
        ) : <Link to="/model-features"><span><small>You've reached the end</small><strong>All 18 features</strong></span><ArrowRight size={15} aria-hidden="true" /></Link>}
      </nav>
    </main>
  );
}

function ModelFeaturesPage() {
  const { featureId } = useParams();
  const feature = featureId ? getModelFeature(featureId) : null;

  if (featureId && !feature) {
    return (
      <main className="main-content model-features-page">
        <Link className="model-feature-back" to="/model-features"><ArrowLeft size={16} aria-hidden="true" /> All model features</Link>
        <section className="model-feature-not-found">
          <h1>Feature not found</h1>
          <p>That feature is not part of the current 18-input model contract.</p>
          <Link to="/model-features">Browse all model features <ArrowRight size={15} aria-hidden="true" /></Link>
        </section>
      </main>
    );
  }

  return feature ? <FeatureDetail feature={feature} /> : <FeatureGallery />;
}

export default ModelFeaturesPage;

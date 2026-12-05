import {
  ArrowRight,
  BarChart3,
  GitBranch,
  Github,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/entry-pages.css";

function LandingPage() {
  return (
    <main className="public-site">
      <header className="public-header">
        <Link className="brand public-brand" to="/" aria-label="CodeCourt home">
          <span className="brand-mark"><Scale aria-hidden="true" size={20} /></span>
          <span>CodeCourt</span>
        </Link>
        <nav className="public-header-actions" aria-label="Account">
          <Link className="public-login-link" to="/login">Log in</Link>
          <Link className="public-signup-button" to="/signup">Create account <ArrowRight size={15} /></Link>
        </nav>
      </header>

      <section className="public-hero">
        <div className="public-hero-copy">
          <span className="public-eyebrow"><Sparkles size={14} /> CONTRIBUTION INTELLIGENCE</span>
          <h1>See the work behind the <span>code.</span></h1>
          <p>
            CodeCourt turns public GitHub activity into a clearer picture of
            how a team builds together—beyond commit counts and lines changed.
          </p>
          <div className="public-hero-actions">
            <a className="public-primary-button" href="#how-it-works">See how it works <ArrowRight size={16} /></a>
          </div>
          <div className="public-trust-note"><ShieldCheck size={15} /> Public repositories · Scores are evidence, not verdicts</div>
        </div>

        <div className="public-visual" aria-label="Illustration of repository contribution insights">
          <div className="visual-glow" />
          <div className="visual-window">
            <div className="visual-window-top">
              <span className="visual-brand-mark"><Scale size={14} /></span>
              <span>team-insights / overview</span>
              <span className="visual-live"><i /> LIVE VIEW</span>
            </div>
            <div className="visual-score-row">
              <div><small>CONTRIBUTOR BALANCE</small><strong>In context<span>.</span></strong></div>
              <div className="visual-donut"><span>6<small>signals</small></span></div>
            </div>
            <div className="visual-chart">
              <div className="visual-chart-label"><span>Contribution signals</span><span>Last 12 weeks</span></div>
              <div className="visual-bars" aria-hidden="true">
                {[38, 58, 45, 70, 53, 84, 66, 94, 72, 81, 61, 100].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="visual-chart-axis"><span>JAN</span><span>FEB</span><span>MAR</span><span>APR</span></div>
            </div>
            <div className="visual-people">
              <div className="visual-avatar visual-avatar-one">AM</div>
              <div className="visual-avatar visual-avatar-two">JK</div>
              <div className="visual-avatar visual-avatar-three">RL</div>
              <div className="visual-people-label"><strong>Team contributions</strong><small>Signals, not just totals</small></div>
              <BarChart3 size={18} />
            </div>
          </div>
          <div className="visual-floating-card"><GitBranch size={16} /><span><strong>Repository analyzed</strong><small>Transparent signal breakdown</small></span><i /></div>
          <div className="visual-orbit visual-orbit-one" />
          <div className="visual-orbit visual-orbit-two" />
        </div>
      </section>

      <section className="public-feature-strip" id="how-it-works">
        <article><span className="public-feature-icon"><Github size={19} /></span><div><h2>Start with a repository</h2><p>Analyze a public GitHub project without connecting an account.</p></div></article>
        <article><span className="public-feature-icon"><BarChart3 size={19} /></span><div><h2>Read six contribution signals</h2><p>Explore work, code survival, ownership, reviews, issues, and consistency.</p></div></article>
        <article><span className="public-feature-icon"><Scale size={19} /></span><div><h2>Keep the context</h2><p>Review rankings, timelines, anomalies, and a shareable PDF report.</p></div></article>
      </section>

      <footer className="public-footer"><span>© {new Date().getFullYear()} CodeCourt</span><span>Built for a fairer view of contribution.</span></footer>
    </main>
  );
}

export default LandingPage;

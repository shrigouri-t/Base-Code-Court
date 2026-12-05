import {
  ArrowUpRight,
  GitBranch,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/workspace-pages.css";

function OverviewPage() {
  return (
    <main className="main-content overview-page">
      <section className="overview-hero overview-home-hero">
        <div className="overview-hero-copy">
          <span className="overview-eyebrow">
            <GitBranch aria-hidden="true" size={15} />
            YOUR CODECOURT WORKSPACE
          </span>
          <h1>A clearer view of the work behind the <span>code.</span></h1>
          <p>
            Explore repository activity, revisit your recent work, and find your
            reports—all from one focused workspace.
          </p>
          <div className="overview-hero-note">
            <ShieldCheck aria-hidden="true" size={14} />
            Public repository analysis · Context over raw totals
          </div>
        </div>

        <div className="overview-home-visual" aria-hidden="true">
          <div className="home-visual-orbit home-visual-orbit-one" />
          <div className="home-visual-orbit home-visual-orbit-two" />
          <div className="home-visual-card">
            <div className="home-visual-heading">
              <span className="home-visual-mark"><GitBranch size={16} /></span>
              <span><strong>Repository insights</strong><small>Work, viewed in context</small></span>
              <span className="home-visual-status" />
            </div>
            <div className="home-visual-code">
              <span>01</span><i className="code-short" /><i className="code-long" />
              <span>02</span><i className="code-medium" /><i className="code-short code-green" />
              <span>03</span><i className="code-long code-purple" />
              <span>04</span><i className="code-short" /><i className="code-medium code-green" />
              <span>05</span><i className="code-medium code-purple" />
            </div>
            <div className="home-visual-footer"><span /><i /><i /><i /><small>Activity over time</small></div>
          </div>
        </div>
        <span className="overview-hero-orbit overview-hero-orbit-one" aria-hidden="true" />
        <span className="overview-hero-orbit overview-hero-orbit-two" aria-hidden="true" />
      </section>

      <footer className="home-principle">
        <span><ShieldCheck size={16} /></span>
        <p>CodeCourt scores are evidence to support human review—not a complete measure of a person or their work.</p>
        <Link to="/help">About this project <ArrowUpRight size={14} /></Link>
      </footer>
    </main>
  );
}

export default OverviewPage;

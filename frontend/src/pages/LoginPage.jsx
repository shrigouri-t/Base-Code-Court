import { ArrowLeft, ArrowRight, Scale, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getErrorMessage, loginAccount, registerAccount } from "../services/api";
import { savePreviewUser } from "../services/workspaceStorage";
import "../styles/entry-pages.css";

function LoginPage({ signUp = false }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = signUp
        ? await registerAccount(name, email, password)
        : await loginAccount(email, password);
      savePreviewUser(user);
      const destination = location.state?.from;
      navigate(destination ? `${destination.pathname}${destination.search || ""}` : "/dashboard", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark"><Scale aria-hidden="true" size={20} /></span><span>CodeCourt</span>
        </Link>
        <div className="auth-story-copy">
          <span className="public-eyebrow">A CLEARER VIEW OF CONTRIBUTION</span>
          <h1>Build a better picture of the work.</h1>
          <p>Analyze public repositories and explore the signals behind every contributor score.</p>
          <div className="auth-story-card"><ShieldCheck size={18} /><span><strong>Transparent by design</strong><small>Scores support human review—they don't replace it.</small></span></div>
        </div>
        <span className="auth-story-foot">CodeCourt · Contribution intelligence</span>
      </section>
      <section className="auth-form-side">
        <Link className="auth-back-link" to="/"><ArrowLeft size={15} /> Back to home</Link>
        <div className="auth-card">
          <span className="auth-card-icon"><Scale size={19} /></span>
          <span className="public-eyebrow">{signUp ? "YOUR WORKSPACE STARTS HERE" : "WELCOME BACK"}</span>
          <h2>{signUp ? "Create your account" : "Log in to CodeCourt"}</h2>
          <p className="auth-intro">{signUp ? "Create an account to start using your contribution workspace." : "Sign in to continue to your contribution workspace."}</p>
          <form onSubmit={handleSubmit} className="auth-form">
            {signUp && (
              <label>
                Your name
                <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ada Lovelace" required />
              </label>
            )}
            <label>
              Email address
              <input autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
            </label>
            <label>
              Password
              <input autoComplete={signUp ? "new-password" : "current-password"} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={signUp ? "At least 12 characters" : "Your password"} minLength={signUp ? 12 : 1} maxLength={128} required />
            </label>
            {!signUp && <Link className="auth-forgot-link" to="/#how-it-works">Need help signing in?</Link>}
            {error && <p className="auth-form-error" role="alert">{error}</p>}
            <button type="submit" className="public-primary-button auth-submit" disabled={submitting}>{submitting ? "Please wait…" : signUp ? "Create account" : "Log in"} <ArrowRight size={16} /></button>
          </form>
          <div className="auth-preview-note"><ShieldCheck size={15} /><span><strong>Secure sign-in:</strong> passwords are stored as salted, one-way hashes. Your session uses an HttpOnly cookie.</span></div>
          <div className="auth-switch">
            {signUp ? "Already have a profile?" : "New to CodeCourt?"}
            <Link to={signUp ? "/login" : "/signup"}>{signUp ? "Log in" : "Create account"}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
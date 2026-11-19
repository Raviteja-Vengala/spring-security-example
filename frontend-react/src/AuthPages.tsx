import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck } from "lucide-react";
import { authApi, errorMessage } from "./api";
import { useAuth } from "./useAuth";
import { Brand, Notice } from "./components";

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const message = (location.state as { message?: string } | null)?.message;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try { await signIn(username.trim(), password); navigate("/", { replace: true }); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  return <div className="auth-page">
    <section className="auth-story"><Brand /><div className="story-content"><span className="story-kicker"><GraduationCap size={16} /> YOUR NEXT CHAPTER STARTS HERE</span><h1>Make room for<br /><span>what’s next.</span></h1><p>Build your skills, find your focus, and keep moving forward—one course at a time.</p><div className="story-orbit"><div className="orbit-ring ring-a" /><div className="orbit-ring ring-b" /><div className="orbit-core"><GraduationCap size={46} /></div><span className="orbit-dot dot-a" /><span className="orbit-dot dot-b" /><span className="orbit-dot dot-c" /></div><div className="story-foot"><ShieldCheck size={16} /> A focused, secure learning space</div></div><div className="story-bottom">COURSEWAY · LEARN AT YOUR PACE</div></section>
    <section className="auth-form-side"><div className="auth-form-wrap"><div className="auth-mobile-brand"><Brand /></div><div className="auth-heading"><span className="eyebrow">WELCOME BACK</span><h2>Sign in to Courseway</h2><p>Continue where your learning left off.</p></div>
      {message && <Notice tone="success">{message}</Notice>}{error && <Notice>{error}</Notice>}
      <form className="auth-form" onSubmit={submit}><label className="field-label" htmlFor="username">Username</label><input className="text-input" id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter your username" required /><label className="field-label" htmlFor="password">Password</label><div className="password-wrap"><input className="text-input" id="password" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /><button type="button" className="password-toggle" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div><button className="button button-primary auth-submit" disabled={busy}>{busy ? <><span className="button-spinner" />Signing in...</> : <>Sign in <ArrowRight size={17} /></>}</button></form>
      <div className="auth-switch">New to Courseway? <Link to="/register">Create an account</Link></div><div className="demo-hint"><b>Demo account</b><span>asha <i>·</i> asha-dev-pw</span><small>Development credentials from the project README.</small></div><p className="auth-security"><ShieldCheck size={14} /> Your session is protected by the Courseway API.</p>
    </div></section>
  </div>;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      await authApi.register(username.trim(), password);
      navigate("/login", { replace: true, state: { message: "Your student account is ready. Sign in to continue." } });
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  return <div className="auth-page">
    <section className="auth-story"><Brand /><div className="story-content"><span className="story-kicker"><GraduationCap size={16} /> START WITH ONE STEP</span><h1>Curiosity looks<br /><span>good on you.</span></h1><p>Create your student account and explore the courses already available in your learning space.</p><div className="story-orbit"><div className="orbit-ring ring-a" /><div className="orbit-ring ring-b" /><div className="orbit-core"><GraduationCap size={46} /></div><span className="orbit-dot dot-a" /><span className="orbit-dot dot-b" /><span className="orbit-dot dot-c" /></div><div className="story-foot"><ShieldCheck size={16} /> Passwords are stored as hashes by the API</div></div><div className="story-bottom">COURSEWAY · LEARN AT YOUR PACE</div></section>
    <section className="auth-form-side"><div className="auth-form-wrap"><div className="auth-mobile-brand"><Brand /></div><div className="auth-heading"><span className="eyebrow">JOIN COURSEWAY</span><h2>Create your account</h2><p>Registration creates a student account.</p></div>
      {error && <Notice>{error}</Notice>}
      <form className="auth-form" onSubmit={submit}><label className="field-label" htmlFor="username">Username</label><input className="text-input" id="username" autoComplete="username" minLength={3} maxLength={30} value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Choose a username" required /><label className="field-label" htmlFor="password">Password</label><div className="password-wrap"><input className="text-input" id="password" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required /><button type="button" className="password-toggle" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div><label className="field-label" htmlFor="confirm">Confirm password</label><input className="text-input" id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Type your password again" required /><p className="field-note">Usernames 3–30 characters; passwords 8–72 characters.</p><button className="button button-primary auth-submit" disabled={busy}>{busy ? <><span className="button-spinner" />Creating account...</> : <>Create student account <ArrowRight size={17} /></>}</button></form>
      <div className="auth-switch">Already registered? <Link to="/login">Sign in</Link></div><p className="auth-security"><ShieldCheck size={14} /> Your password is never stored in this browser.</p>
    </div></section>
  </div>;
}
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiUser, FiEye, FiEyeOff, FiCheckSquare } from 'react-icons/fi';
import { FaGoogle, FaApple, FaFacebookF } from 'react-icons/fa';
import { hash, strong } from '../utils/helpers';

const heads = { login: ['Welcome', 'Back!', 'Sign in to continue your journey'], signup: ['Create', 'Account', 'Start organising your day'], forgot: ['Reset', 'Password', 'Set a new password for your account'] };

export default function Auth({ mode, auth, notify }) {
  const go = useNavigate();
  const [f, setF] = useState({ name: '', email: '', pass: '', confirm: '' });
  const [found, setFound] = useState(null);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const input = (k, Icon, label, type = 'text') => (
    <label className="pill">
      <Icon />
      <input type={type === 'password' && show ? 'text' : type} placeholder={label} aria-label={label} required value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setError(''); }} />
      {type === 'password' && <button type="button" className="icon" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <FiEye /> : <FiEyeOff />}</button>}
    </label>
  );
  const weak = 'Use 8+ characters with a letter and a number.';
  const done = (msg) => { notify(msg); go('/'); };
  const submit = (e) => {
    e.preventDefault();
    if (mode === 'login') {
      const r = auth.login(f.email, f.pass, remember);
      if (r === 'blocked') return setError('This account is blocked. Contact the admin.');
      return r ? done('Welcome back') : setError('Email or password is incorrect.');
    }
    if (mode === 'signup') {
      if (f.name.trim().length < 2) return setError('Enter your name (2+ characters).');
      if (auth.find(f.email)) return setError('This email is already registered.');
      if (!strong(f.pass)) return setError(weak);
      auth.signup(f.name, f.email, f.pass); return done('Account created');
    }
    if (!found) { const u = auth.find(f.email); if (u?.role === 'admin') return setError('Admin password cannot be reset here.'); if (u?.blocked) return setError('This account is blocked. Contact the admin.'); return u ? setFound(u) : setError('No account uses this email.'); }
    if (!strong(f.pass)) return setError(weak);
    if (f.pass !== f.confirm) return setError('Passwords do not match.');
    auth.update(found.id, { passHash: hash(f.pass) }); notify('Password updated. Log in now.'); go('/login');
  };
  const [a, b, sub] = heads[mode];
  return (
    <main className="auth">
      <div className="card">
        <div className="art"><i /><i /><i /><FiCheckSquare /><strong>Todo App</strong></div>
        <form onSubmit={submit}>
          <h1>{a} <b>{b}</b></h1>
          <p>{sub}</p>
          {mode === 'signup' && input('name', FiUser, 'Name')}
          {!found && input('email', FiMail, 'Email', 'email')}
          {(mode !== 'forgot' || found) && input('pass', FiLock, found ? 'New password' : 'Password', 'password')}
          {found && input('confirm', FiLock, 'Confirm password', 'password')}
          {mode === 'login' && <div className="row between"><label className="remember"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>}
          {error && <span className="fail" role="alert">{error}</span>}
          <button className="go">{mode === 'login' ? 'Log In' : mode === 'signup' ? 'Sign Up' : found ? 'Save password' : 'Continue'}</button>
          {mode !== 'forgot' && <>
            <div className="or">or continue with</div>
            <div className="social">{[['Google', FaGoogle], ['Apple', FaApple], ['Facebook', FaFacebookF]].map(([n, Icon]) => <button type="button" key={n} aria-label={`Continue with ${n}`} title={`Continue with ${n}`} onClick={() => (auth.social(n) ? done(`Signed in with ${n}`) : setError('This account is blocked. Contact the admin.'))}><Icon /></button>)}</div>
          </>}
          <p className="switch">{mode === 'login' ? <>Don’t have an account? <Link to="/signup">Sign Up</Link></> : <Link to="/login">Back to Log In</Link>}</p>
        </form>
      </div>
    </main>
  );
}

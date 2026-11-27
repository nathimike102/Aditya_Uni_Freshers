import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase';
import { saveProfile } from '../lib/db';
import { useApp } from '../lib/auth';
import { dateStamp, formatTime, weekday } from '../lib/event';
import SiteShell from '../components/SiteShell';
import Lasers from '../components/Lasers';
import Notice from '../components/ui/Notice';
import Spinner from '../components/ui/Spinner';

const AUTH_ERRORS = {
  'auth/invalid-credential': 'That email and password don’t match. Check both and try again.',
  'auth/wrong-password': 'That email and password don’t match. Check both and try again.',
  'auth/user-not-found': 'There’s no account with that email. Create one instead.',
  'auth/email-already-in-use': 'There’s already an account with that email. Sign in instead.',
  'auth/invalid-email': 'That doesn’t look like an email address.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/missing-password': 'Enter your password.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute, then try again.',
  'auth/network-request-failed': 'You seem to be offline. Check your connection and try again.',
};

const friendly = (error) => AUTH_ERRORS[error?.code] || 'Something went wrong signing you in. Try again.';

const MODES = {
  signup: { title: 'Create your account', cta: 'Create account' },
  signin: { title: 'Welcome back', cta: 'Sign in' },
  reset: { title: 'Reset your password', cta: 'Send reset link' },
};

const Auth = () => {
  const { event, refreshProfile } = useApp();
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setInfo('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Enter your name as you want it on your pass.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo(`If there’s an account for ${email.trim()}, a reset link is on its way. Check your inbox and spam folder.`);
        setMode('signin');
      } else if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(user, { displayName: name.trim() });
        await saveProfile(user.uid, { displayName: name.trim(), email: user.email });
        await refreshProfile();
      } else {
        const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
        await saveProfile(user.uid, { email: user.email, displayName: user.displayName });
        await refreshProfile();
      }
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  const current = MODES[mode];

  return (
    <SiteShell>
      <div className="relative isolate overflow-hidden">
        <Lasers intensity={0.45} />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-5 pb-24 pt-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:pt-16">
          <section aria-labelledby="claim-title">
            <p className="font-narrow text-xl font-bold uppercase text-gold">
              {weekday(event)} {dateStamp(event)} · Doors {formatTime(event.startTime)}
            </p>
            <h1 id="claim-title" className="display-wide mt-4 text-[clamp(3.4rem,9vw,7.5rem)] text-cream">
              Claim
              <br />
              your <span className="text-signal">pass.</span>
            </h1>
            <p className="mt-6 max-w-prose text-lg leading-relaxed text-cream/85">
              Paid the crew and got your key? Make an account, enter the key, and your QR pass is yours. Takes about a minute.
            </p>
            <p className="mt-4 text-[15px] text-mist">
              No key yet?{' '}
              <a href="/#passes" className="font-semibold text-cream underline decoration-cream/30 underline-offset-4 hover:decoration-cream">
                See passes and prices
              </a>
            </p>
          </section>

          <section aria-labelledby="auth-title" className="on-cream rounded-[28px] bg-cream p-7 text-ink shadow-[0_50px_100px_-30px_rgba(0,0,0,0.7)] sm:p-10">
            {mode !== 'reset' && (
              <div role="tablist" aria-label="Account" className="mb-7 grid grid-cols-2 rounded-full bg-ink/5 p-1">
                {[
                  ['signup', 'New here'],
                  ['signin', 'I have an account'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    type="button"
                    aria-selected={mode === id}
                    onClick={() => switchMode(id)}
                    className={`rounded-full px-3 py-2.5 text-sm font-bold transition-colors ${mode === id ? 'bg-ink text-cream' : 'text-ink-soft hover:text-ink'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <h2 id="auth-title" className="font-narrow text-3xl font-bold uppercase leading-none">
              {current.title}
            </h2>
            {mode === 'reset' && <p className="mt-2 text-[15px] text-ink-soft">Enter the email you signed up with and we’ll send you a link.</p>}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              {mode === 'signup' && (
                <div>
                  <label htmlFor="name" className="label-light">
                    Your name, as it goes on the pass
                  </label>
                  <input id="name" className="field-light" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoCapitalize="words" maxLength={60} required />
                </div>
              )}
              <div>
                <label htmlFor="email" className="label-light">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  className="field-light"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck="false"
                  required
                />
              </div>
              {mode !== 'reset' && (
                <div>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="password" className="label-light">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button type="button" onClick={() => switchMode('reset')} className="text-sm font-semibold text-ink-soft underline decoration-ink/25 underline-offset-4 hover:text-ink">
                        Forgot it?
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    className="field-light"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                  />
                  {mode === 'signup' && <p className="mt-1.5 text-sm text-ink-faint">At least 6 characters.</p>}
                </div>
              )}

              <Notice type="error">{error}</Notice>
              <Notice type="success">{info}</Notice>

              <button type="submit" disabled={busy} className="btn btn-signal btn-lg w-full">
                {busy ? <Spinner label="One moment…" /> : current.cta}
              </button>
            </form>

            {mode === 'reset' && (
              <button type="button" className="link-ink mt-5" onClick={() => switchMode('signin')}>
                Back to sign in
              </button>
            )}
            <p className="mt-6 text-xs text-ink-faint">
              By continuing you agree to follow the door crew’s instructions on the night. <Link to="/#faq" className="underline underline-offset-2">FAQ</Link>
            </p>
          </section>
        </div>
      </div>
    </SiteShell>
  );
};

export default Auth;

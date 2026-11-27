import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import { BarChart3, CalendarCog, KeyRound, LogOut, ScanLine } from 'lucide-react';
import { useApp } from '../../lib/auth';
import { getProfiles, subscribeKeys, subscribeTickets } from '../../lib/db';
import Wordmark from '../../components/ui/Wordmark';
import Notice from '../../components/ui/Notice';
import Splash from '../Splash';
import { copyText } from '../../utils/ticketUtils';

const TABS = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/door', label: 'Door', icon: ScanLine },
  { to: '/admin/keys', label: 'Access keys', icon: KeyRound },
  { to: '/admin/event', label: 'Event', icon: CalendarCog },
];

const NoAccess = ({ user, signOut }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mx-auto max-w-xl px-5 py-20">
      <Wordmark />
      <h1 className="mt-10 font-narrow text-4xl font-bold text-cream">This area is for organisers</h1>
      <p className="mt-4 text-lg text-mist">
        You’re signed in as {user.email}, which isn’t on the organiser list. If you’re on the crew, send the event owner your
        account ID below. They add it under <code className="text-cream">admins</code> in the Firebase console.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-md border border-night-line bg-night-deep/60 px-4 py-3">
        <code className="break-all text-cream">{user.uid}</code>
        <button type="button" className="btn btn-ghost min-h-[36px] px-3 py-1 text-sm" onClick={async () => setCopied(await copyText(user.uid))}>
          {copied ? 'Copied' : 'Copy ID'}
        </button>
      </div>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn btn-cream">
          Go to my pass
        </Link>
        <button type="button" onClick={signOut} className="btn btn-ghost">
          Sign out
        </button>
      </div>
    </div>
  );
};

const AdminLayout = () => {
  const { user, isAdmin, loading, signOut, event } = useApp();
  const [tickets, setTickets] = useState(null);
  const [keys, setKeys] = useState(null);
  const [profiles, setProfiles] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return undefined;
    const onError = () => setError('Live data stopped updating. Check your connection and reload the page.');
    const offTickets = subscribeTickets(setTickets, onError);
    const offKeys = subscribeKeys(setKeys, onError);
    getProfiles().then(setProfiles).catch(() => {});
    return () => {
      offTickets();
      offKeys();
    };
  }, [isAdmin]);

  if (loading) return <Splash label="Loading…" />;
  if (!user) return <Navigate to="/" replace />;
  if (!isAdmin) return <NoAccess user={user} signOut={signOut} />;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 border-b border-night-line/70 bg-night/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-3 sm:px-8">
          <div className="flex items-baseline gap-3">
            <Wordmark to="/admin" />
            <span className="hidden text-sm text-mist sm:inline">Organiser</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-[14rem] truncate text-sm text-mist md:inline">{user.email}</span>
            <button type="button" onClick={signOut} className="btn btn-ghost min-h-[36px] px-3 py-1.5 text-sm">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
        <nav aria-label="Organiser tools" className="mx-auto max-w-6xl overflow-x-auto px-3 sm:px-6">
          <ul className="flex min-w-max gap-1">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 border-b-2 px-3 py-3 text-[15px] font-medium transition-colors ${
                      isActive ? 'border-gold text-cream' : 'border-transparent text-mist hover:text-cream'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-8 sm:px-8">
        <Notice type="error" surface="dark" className="mb-6">
          {error}
        </Notice>
        <Outlet context={{ tickets, keys, profiles, event, user }} />
      </main>
    </div>
  );
};

export default AdminLayout;

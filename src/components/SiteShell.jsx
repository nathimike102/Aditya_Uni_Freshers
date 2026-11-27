import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import Wordmark from './ui/Wordmark';
import { useApp } from '../lib/auth';
import { BRAND } from '../brand';
import { dateStamp, formatEventDate, formatTimeRange } from '../lib/event';

export const SiteHeader = ({ overlay = false }) => {
  const { user, isAdmin, signOut } = useApp();
  return (
    <header className={`${overlay ? 'absolute inset-x-0 top-0' : 'relative'} z-40`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] font-semibold text-mist md:flex">
          <a href="/#lineup" className="hover:text-cream">
            Lineup
          </a>
          <a href="/#passes" className="hover:text-cream">
            Passes
          </a>
          <a href="/#faq" className="hover:text-cream">
            FAQ
          </a>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link to={isAdmin ? '/admin' : '/pass'} className="btn btn-cream min-h-[42px] px-5 py-2 text-sm">
                {isAdmin ? 'Organiser' : 'My pass'}
              </Link>
              <button type="button" onClick={signOut} aria-label="Sign out" className="rounded-full p-2.5 text-mist hover:bg-white/10 hover:text-cream">
                <LogOut className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              <Link to="/pass" className="hidden px-3 text-sm font-semibold text-mist hover:text-cream sm:inline">
                Have a key?
              </Link>
              <a href="/#passes" className="btn btn-signal min-h-[42px] px-5 py-2 text-sm">
                Get passes
              </a>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export const SiteFooter = () => {
  const { event } = useApp();
  return (
    <footer className="border-t border-night-line bg-night-deep">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="display-wide text-5xl text-cream sm:text-6xl">{dateStamp(event)}</p>
          <p className="mt-3 text-mist">
            {formatEventDate(event)} · {formatTimeRange(event)}
          </p>
        </div>
        <div className="text-[15px] text-mist">
          <p className="font-bold text-cream">{BRAND.fullName}</p>
          <p className="mt-1">Organised by {event.organiser || 'the crew'}.</p>
          <p className="mt-1">{event.venue}</p>
        </div>
        <div className="text-[15px] text-mist">
          <p className="font-bold text-cream">Questions?</p>
          {event.contactEmail ? (
            <a className="mt-1 block text-cream underline decoration-cream/30 underline-offset-4" href={`mailto:${event.contactEmail}`}>
              {event.contactEmail}
            </a>
          ) : (
            <p className="mt-1">Ask anyone on the crew.</p>
          )}
          <p className="mt-4 text-xs">© {new Date().getFullYear()} {BRAND.name}</p>
        </div>
      </div>
    </footer>
  );
};

const SiteShell = ({ children }) => (
  <div className="flex min-h-[100dvh] flex-col">
    <SiteHeader />
    <main className="flex-1">{children}</main>
    <SiteFooter />
  </div>
);

export default SiteShell;

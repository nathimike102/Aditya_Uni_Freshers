import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../lib/auth';
import { getMyTicket, subscribeTicket } from '../lib/db';
import SiteShell from '../components/SiteShell';
import Auth from './Auth';
import GetPass from './GetPass';
import MyPass from './MyPass';
import Splash from './Splash';

const AttendeePass = () => {
  const { user } = useApp();
  const [ticket, setTicket] = useState(undefined);

  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    getMyTicket(user.uid)
      .then((t) => {
        if (cancelled) return;
        setTicket(t);
        // Live: the pass flips to "Checked in" the moment the door scans it.
        if (t) unsubscribe = subscribeTicket(t.id, (live) => live && setTicket(live));
      })
      .catch(() => !cancelled && setTicket(null));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [user.uid]);

  const handleIssued = (t) => {
    setTicket(t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (ticket === undefined) return <Splash />;
  return <SiteShell>{ticket ? <MyPass ticket={ticket} /> : <GetPass onIssued={handleIssued} />}</SiteShell>;
};

/** /pass: sign in → redeem a key → your pass. */
const Pass = () => {
  const { user, isAdmin, loading } = useApp();
  if (loading) return <Splash />;
  if (!user) return <Auth />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <AttendeePass key={user.uid} />;
};

export default Pass;

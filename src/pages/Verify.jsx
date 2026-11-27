import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { useApp } from '../lib/auth';
import { checkInTicket, subscribeTicket } from '../lib/db';
import { formatDateTime } from '../lib/event';
import { extractTicketId } from '../lib/keys';
import SiteShell from '../components/SiteShell';
import Ticket from '../components/Ticket';
import Notice from '../components/ui/Notice';
import Spinner from '../components/ui/Spinner';
import Splash from './Splash';

const Banner = ({ tone, icon: Icon, title, children }) => {
  const tones = { ok: 'bg-cream text-night', used: 'bg-gold text-ink', bad: 'bg-signal text-white' };
  return (
    <div className={`flex items-start gap-4 rounded-[22px] px-6 py-6 sm:px-8 ${tones[tone]}`} role="status">
      <Icon className="mt-1 h-9 w-9 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-narrow text-4xl font-bold uppercase leading-none">{title}</p>
        <p className="mt-2 text-[17px] font-medium opacity-85">{children}</p>
      </div>
    </div>
  );
};

const Verify = () => {
  const { ticketId: param } = useParams();
  const ticketId = extractTicketId(param);
  const { event, isAdmin, user, loading } = useApp();
  const [ticket, setTicket] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ticketId) {
      setTicket(null);
      return undefined;
    }
    return subscribeTicket(ticketId, (t) => setTicket(t));
  }, [ticketId]);

  const checkIn = async () => {
    setBusy(true);
    setError('');
    try {
      await checkInTicket(ticketId, user?.email);
    } catch (err) {
      if (err.code !== 'already') setError(err.message || 'Check-in failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (ticket === undefined || loading) return <Splash label="Checking this pass…" />;

  const admits = ticket?.admits || 1;
  const who = ticket ? (ticket.tier === 'couple' ? `${ticket.userName}${ticket.partnerName ? ` and ${ticket.partnerName}` : ' + 1'}` : '') : '';

  return (
    <SiteShell>
      <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 lg:pt-12">
        <h1 className="sr-only">Pass check</h1>
        {!ticket ? (
          <>
            <Banner tone="bad" icon={XCircle} title="Not a valid pass">
              This link doesn’t match any pass. Ask the guest to open their pass in the app and show the QR code.
            </Banner>
            <Link to="/" className="btn btn-ghost mt-8">
              Go to Sem’s Out
            </Link>
          </>
        ) : (
          <>
            {ticket.isScanned ? (
              <Banner tone="used" icon={Clock3} title="Already checked in">
                Scanned {formatDateTime(ticket.scannedAt)}
                {isAdmin && ticket.scannedBy ? ` by ${ticket.scannedBy}` : ''}. This pass can’t be used again.
              </Banner>
            ) : (
              <Banner tone="ok" icon={CheckCircle2} title={admits > 1 ? 'Valid · admits 2' : 'Valid pass'}>
                Issued to {who || ticket.userName}. Not checked in yet.
              </Banner>
            )}

            {isAdmin && !ticket.isScanned && (
              <div className="mt-5">
                <button type="button" onClick={checkIn} disabled={busy} className="btn btn-signal btn-lg w-full sm:w-auto">
                  {busy ? <Spinner label="Checking in…" /> : admits > 1 ? 'Check in both' : `Check in ${ticket.userName.split(' ')[0]}`}
                </button>
                <Notice type="error" surface="dark" className="mt-3">
                  {error}
                </Notice>
              </div>
            )}

            <div className="mt-10">
              <Ticket
                ticket={ticket}
                event={event}
                stub={
                  <div className="text-center">
                    <p className="font-narrow text-3xl font-bold uppercase text-ink">{ticket.isScanned ? 'Used' : 'Verified'}</p>
                    <p className="mt-1 text-[13px] font-semibold leading-snug text-ink-soft">Checked against the guest list</p>
                  </div>
                }
              />
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
};

export default Verify;

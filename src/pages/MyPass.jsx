import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, FileText, Link2, MessageCircle, Share2 } from 'lucide-react';
import { useApp } from '../lib/auth';
import { dateStamp, weekday } from '../lib/event';
import Ticket from '../components/Ticket';
import Countdown from '../components/Countdown';
import Notice from '../components/ui/Notice';
import Spinner from '../components/ui/Spinner';
import { copyText, downloadTicketImage, downloadTicketPdf, shareTicketImage, ticketUrl } from '../utils/ticketUtils';

const MyPass = ({ ticket }) => {
  const { event, firstName } = useApp();
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(null);
  const exportRef = useRef(null);
  const url = ticketUrl(ticket.id);
  const couple = ticket.tier === 'couple';
  const inviteText = `I've got my pass for ${event.name}, ${weekday(event)} ${dateStamp(event)}. It's going to be the biggest night of the year. Get yours before they're gone: ${window.location.origin}`;

  useEffect(() => {
    QRCode.toDataURL(url, { width: 344, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1A0F2B', light: '#FFFFFF' } })
      .then(setQr)
      .catch(() => setQr(''));
  }, [url]);

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const run = async (action, fn, done) => {
    setBusy(action);
    setMessage(null);
    try {
      const result = await fn();
      const text = typeof done === 'function' ? done(result) : done;
      if (text) setMessage({ type: 'success', text });
    } catch {
      setMessage({ type: 'error', text: 'That didn’t work. Take a screenshot of your pass instead. It scans just as well.' });
    } finally {
      setBusy('');
    }
  };

  const actions = [
    {
      id: 'share',
      label: 'Share pass',
      icon: Share2,
      hidden: typeof navigator !== 'undefined' && !navigator.share,
      onClick: () =>
        run(
          'share',
          async () => {
            const shared = await shareTicketImage(exportRef.current, ticket);
            if (!shared) await downloadTicketImage(exportRef.current, ticket);
            return shared;
          },
          (shared) => (shared ? null : 'Your browser can’t share images, so we saved it instead.'),
        ),
    },
    { id: 'image', label: 'Save image', icon: Download, onClick: () => run('image', () => downloadTicketImage(exportRef.current, ticket), 'Pass saved as an image.') },
    { id: 'pdf', label: 'Save PDF', icon: FileText, onClick: () => run('pdf', () => downloadTicketPdf(exportRef.current, ticket), 'Pass saved as a PDF.') },
    { id: 'link', label: 'Copy pass link', icon: Link2, onClick: () => run('link', () => copyText(url), 'Link copied. Anyone with it can check your pass is real.') },
  ].filter((a) => !a.hidden);

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 lg:pt-14">
      <h1 className="display-wide text-[clamp(3.4rem,10vw,8rem)] text-cream">
        {ticket.isScanned ? (
          <>
            Enjoy it, <span className="text-signal">{firstName}.</span>
          </>
        ) : (
          <>
            You’re {couple ? 'both ' : ''}
            <span className="text-signal">in.</span>
          </>
        )}
      </h1>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <p className="max-w-prose text-lg text-cream/85">
          {ticket.isScanned
            ? 'Your pass has been scanned at the door, so it can’t be used again. Go find your people.'
            : 'This is your pass. Screenshot it or save it, and turn your brightness up at the door.'}
        </p>
        {!ticket.isScanned && <Countdown event={event} />}
      </div>

      <div ref={exportRef} className="mt-12 bg-night sm:-mx-6 sm:p-6">
        <Ticket ticket={ticket} event={event} qrDataUrl={qr} animate />
      </div>

      <div className="no-print mt-8 flex flex-wrap gap-3">
        {actions.map(({ id, label, icon: Icon, onClick }) => (
          <button key={id} type="button" onClick={onClick} disabled={Boolean(busy)} className="btn btn-ghost">
            {busy === id ? <Spinner className="h-4 w-4" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
            {label}
          </button>
        ))}
      </div>
      {message?.text && (
        <Notice type={message.type} surface="dark" className="mt-4 max-w-prose">
          {message.text}
        </Notice>
      )}

      {!ticket.isScanned && (
      <section aria-labelledby="crew-title" className="mt-16 rounded-[28px] bg-signal p-8 text-night sm:p-10">
        <h2 id="crew-title" className="display-wide text-[clamp(2.2rem,6vw,4rem)]">
          Don’t go alone.
        </h2>
        <p className="mt-3 max-w-prose text-lg font-semibold text-night/80">
          It’s better when your whole group is there. Send them the link before passes run out.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noreferrer" className="btn btn-ink btn-lg">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            Invite on WhatsApp
          </a>
          <button type="button" onClick={() => run('invite', () => copyText(inviteText), 'Invite copied. Paste it in your group chat.')} className="btn btn-ghost-ink btn-lg">
            Copy invite
          </button>
        </div>
      </section>
      )}

      <section aria-labelledby="before-title" className="mt-16 max-w-prose">
        <h2 id="before-title" className="font-narrow text-3xl font-bold uppercase text-cream">
          Before you go
        </h2>
        <ul className="mt-5 space-y-3 text-[17px] leading-relaxed text-mist">
          <li>Your pass works once. After it’s scanned it can’t be used again, so don’t post the QR code.</li>
          {couple && <li>Arrive together. One scan lets you both in.</li>}
          {event.venueNote && <li>{event.venueNote}</li>}
          {event.dressCode && <li>Dress code: {event.dressCode}</li>}
          <li>Bring your student ID in case the door asks.</li>
        </ul>
      </section>
    </div>
  );
};

export default MyPass;

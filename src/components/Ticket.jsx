import { forwardRef } from 'react';
import { BRAND, TIERS } from '../brand';
import { dateStamp, formatClock, formatTime, weekday } from '../lib/event';
import { shortTicketId } from '../lib/keys';

const Field = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-mist">{label}</dt>
    <dd className="mt-1 break-words font-narrow text-[17px] font-semibold leading-[1.35] text-cream">{children}</dd>
  </div>
);

/**
 * The festival pass. Uses only fixed-width fonts and linear gradients so the
 * html2canvas export matches the screen. Notches assume a night-coloured page.
 */
const Ticket = forwardRef(function Ticket(
  { ticket, event, qrDataUrl, showQr = true, animate = false, stub, stacked = false, className = '' },
  ref,
) {
  const wide = (classes) => (stacked ? '' : classes);
  const scanned = Boolean(ticket?.isScanned);
  const tier = TIERS[ticket?.tier] || TIERS.single;
  const passId = shortTicketId(ticket?.id) || 'SAMPLE00';

  return (
    <article
      ref={ref}
      aria-label={`${tier.label} pass for ${ticket?.userName || 'guest'}`}
      className={`relative flex w-full flex-col overflow-hidden rounded-[22px] shadow-[0_50px_100px_-30px_rgba(255,69,48,0.45)] ${wide('sm:flex-row')} ${animate ? 'ticket-rise' : ''} ${className}`}
    >
      {/* Main */}
      <div
        className={`relative flex-1 overflow-hidden px-6 pb-7 pt-8 text-cream ${wide('sm:px-9 sm:pb-9 sm:pt-10')}`}
        style={{
          backgroundColor: '#1E0D33',
          backgroundImage:
            'linear-gradient(140deg, rgba(255,69,48,0.55) 0%, rgba(255,69,48,0) 38%), linear-gradient(320deg, rgba(255,200,61,0.28) 0%, rgba(255,200,61,0) 40%)',
        }}
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2" style={{ backgroundImage: 'linear-gradient(90deg,#FF4530,#FFC83D 35%,#FF7A66 65%,#B9A9D9)' }} />

        <header className="flex items-start justify-between gap-3">
          <p className="text-[22px] font-black uppercase leading-none tracking-[-0.02em]">
            {BRAND.name} <span className="text-gold">{BRAND.edition}</span>
          </p>
          <span className={`tag shrink-0 px-3 py-1 text-[11px] uppercase tracking-[0.08em] ${ticket?.tier === 'couple' ? 'bg-gold text-ink' : 'bg-signal text-white'}`}>
            {tier.label} · admits {tier.admits}
          </span>
        </header>

        <div className="mt-5 flex items-end gap-4">
          <p className="text-[72px] font-black leading-none tracking-[-0.04em] text-cream sm:text-[84px]">{dateStamp(event) || '—'}</p>
          <p className="pb-3 text-sm font-semibold leading-snug text-mist">
            {weekday(event)}
            <br />
            Doors {formatTime(event?.startTime)}
          </p>
        </div>

        <div className="mt-9">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-mist">Admit</p>
          <h2 className="mt-1 font-narrow text-[2.1rem] font-bold uppercase leading-[0.95] sm:text-[2.5rem]">{ticket?.userName || 'Your name here'}</h2>
          {ticket?.tier === 'couple' && (
            <p className="mt-1 font-narrow text-xl font-bold uppercase text-gold">+ {ticket.partnerName || 'your plus one'}</p>
          )}
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-white/15 pt-4">
          <Field label="Venue">{event?.venue}</Field>
          <Field label="Dress">{(event?.dressCode || '').split('.')[0] || 'Come as you are'}</Field>
          <Field label="Pass">{passId}</Field>
        </dl>

        {scanned && (
          <div
            aria-hidden="true"
            className="stamp-in pointer-events-none absolute right-4 top-1/2 rounded-lg border-4 border-signal px-4 py-2 text-center text-signal"
            style={{ transform: 'rotate(-14deg)', marginTop: -36, background: 'rgba(22,10,38,0.75)' }}
          >
            <p className="text-2xl font-black uppercase leading-none">Checked in</p>
            <p className="mt-1 text-sm font-bold">{formatClock(ticket.scannedAt)}</p>
          </div>
        )}
      </div>

      {/* Perforation */}
      <div aria-hidden="true" className={`relative h-0 ${wide('sm:h-auto sm:w-0')}`}>
        <span className="absolute -left-3.5 -top-3.5 z-10 h-7 w-7 rounded-full bg-night" />
        <span className={`absolute -right-3.5 -top-3.5 z-10 h-7 w-7 rounded-full bg-night ${wide('sm:-bottom-3.5 sm:-left-3.5 sm:right-auto sm:top-auto')}`} />
        <span className={`absolute inset-x-5 top-0 z-10 border-t-2 border-dashed border-ink/25 ${wide('sm:inset-x-auto sm:inset-y-5 sm:left-0 sm:border-l-2 sm:border-t-0')}`} />
      </div>

      {/* Stub */}
      <div className={`flex flex-col items-center justify-center gap-3 bg-cream px-6 py-7 text-ink ${wide('sm:w-[250px]')}`}>
        {stub ||
          (showQr ? (
            <>
              <div className="rounded-xl bg-white p-2.5 shadow-[0_0_0_1px_rgba(26,15,43,0.1)]">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QR code for pass ${passId}`} width="172" height="172" className="block h-[172px] w-[172px]" />
                ) : (
                  <div className="h-[172px] w-[172px] animate-pulse rounded bg-ink/5" />
                )}
              </div>
              <p className="text-center text-[13px] font-semibold leading-snug text-ink-soft">
                {scanned ? `Scanned ${formatClock(ticket.scannedAt)}` : ticket?.tier === 'couple' ? 'One scan lets you both in' : 'Scan at the door'}
              </p>
            </>
          ) : null)}
      </div>
    </article>
  );
});

export default Ticket;

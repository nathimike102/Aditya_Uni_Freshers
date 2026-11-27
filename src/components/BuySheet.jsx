import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, MessageCircle, Smartphone, X } from 'lucide-react';
import { TIERS } from '../brand';
import { formatEventDate, formatTierPrice, upiLink, whatsappLink } from '../lib/event';
import { copyText } from '../utils/ticketUtils';

/** How to pay for a tier: UPI deep link, UPI ID to copy, and a pre-filled WhatsApp message. */
export const BuyOptions = ({ event, tier, tone = 'light' }) => {
  const [copied, setCopied] = useState(false);
  const price = formatTierPrice(event, tier);
  const upi = upiLink(event, tier);
  const wa = whatsappLink(
    event,
    `Hi! I'd like a ${TIERS[tier].label.toLowerCase()} pass (${price}) for ${event.name} on ${formatEventDate(event)}. ${upi ? 'Paying by UPI now, screenshot coming.' : 'How do I pay?'}`,
  );
  const muted = tone === 'light' ? 'text-ink-soft' : 'text-mist';
  const strong = tone === 'light' ? 'text-ink' : 'text-cream';

  if (!upi && !wa) {
    return (
      <p className={`text-[15px] ${muted}`}>
        Passes are sold by the crew. {event.contactEmail ? `Email ${event.contactEmail}` : 'Ask anyone on the crew'} for a {TIERS[tier].label.toLowerCase()}{' '}
        key.
      </p>
    );
  }

  return (
    <ol className="space-y-5">
      <li>
        <p className={`text-sm font-bold ${strong}`}>1 · Pay {price}</p>
        {upi ? (
          <div className="mt-2 space-y-2">
            <a href={upi} className="btn btn-signal w-full">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
              Pay {price} with UPI
            </a>
            <div className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 ${tone === 'light' ? 'bg-ink/5' : 'bg-white/5'}`}>
              <p className={`truncate text-sm ${muted}`}>
                UPI ID <span className={`font-semibold ${strong}`}>{event.upiId}</span>
              </p>
              <button
                type="button"
                className={`inline-flex items-center gap-1 text-sm font-semibold ${strong}`}
                onClick={async () => {
                  if (await copyText(event.upiId)) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }
                }}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className={`text-xs ${muted}`}>The UPI button opens GPay, PhonePe or Paytm on your phone.</p>
          </div>
        ) : (
          <p className={`mt-1 text-[15px] ${muted}`}>Message the crew and they’ll tell you how to pay.</p>
        )}
      </li>
      {wa && (
        <li>
          <p className={`text-sm font-bold ${strong}`}>2 · Send your screenshot</p>
          <a href={wa} target="_blank" rel="noreferrer" className={`btn mt-2 w-full ${tone === 'light' ? 'btn-ink' : 'btn-cream'}`}>
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            Message the crew on WhatsApp
          </a>
        </li>
      )}
      <li>
        <p className={`text-sm font-bold ${strong}`}>{wa ? '3' : '2'} · Get your key, claim your pass</p>
        <p className={`mt-1 text-[15px] ${muted}`}>
          The crew sends you a 12-character key.{' '}
          <Link to="/pass" className={tone === 'light' ? 'link-ink' : 'font-semibold text-cream underline underline-offset-4'}>
            Enter it here
          </Link>{' '}
          and your QR pass appears.
        </p>
      </li>
    </ol>
  );
};

const BuySheet = ({ event, tier, onClose }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return undefined;
    if (!el.open) el.showModal();
    const onCancel = (e) => {
      e.preventDefault();
      onClose();
    };
    el.addEventListener('cancel', onCancel);
    return () => el.removeEventListener('cancel', onCancel);
  }, [onClose]);

  const t = TIERS[tier];
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="buy-title"
      onClick={(e) => e.target === dialogRef.current && onClose()}
      className="on-cream m-auto w-[min(440px,calc(100vw-24px))] rounded-3xl bg-cream p-0 text-ink shadow-2xl backdrop:bg-night-deep/80 backdrop:backdrop-blur-sm"
    >
      <div className="relative p-6 sm:p-8">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full p-2 text-ink-soft hover:bg-ink/5 hover:text-ink">
          <X className="h-5 w-5" />
        </button>
        <p className="text-sm font-bold text-signal">{t.label} pass · admits {t.admits}</p>
        <h2 id="buy-title" className="mt-1 font-narrow text-5xl font-bold leading-none">
          {formatTierPrice(event, tier)}
        </h2>
        <p className="mt-2 text-[15px] text-ink-soft">{tier === 'couple' ? 'One pass, two people, one QR code at the door.' : 'Your own pass with your name on it.'}</p>
        <div className="mt-6 border-t border-ink/10 pt-6">
          <BuyOptions event={event} tier={tier} />
        </div>
      </div>
    </dialog>
  );
};

export default BuySheet;

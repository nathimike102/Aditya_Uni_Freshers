import { useState } from 'react';
import { useApp } from '../lib/auth';
import { lookupKey, redeemKey } from '../lib/db';
import { formatKey, normalizeKey } from '../lib/keys';
import { formatTierPrice } from '../lib/event';
import { BuyOptions } from '../components/BuySheet';
import Notice from '../components/ui/Notice';
import Spinner from '../components/ui/Spinner';

const GetPass = ({ onIssued }) => {
  const { user, displayName, firstName, event } = useApp();
  const [key, setKey] = useState('');
  const [keyInfo, setKeyInfo] = useState(null); // set once a couple key is found, to ask for the partner
  const [partner, setPartner] = useState('');
  const [onWall, setOnWall] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [buyTier, setBuyTier] = useState('single');

  const handleChange = (e) => {
    setError('');
    setKeyInfo(null);
    setKey(formatKey(normalizeKey(e.target.value).slice(0, 32)));
  };

  const issue = async (partnerName = '') => {
    const ticket = await redeemKey({ rawKey: key, user, userName: displayName, event, partnerName, showOnWall: onWall });
    onIssued(ticket);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!normalizeKey(key)) {
      setError('Enter the access key the crew sent you.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (keyInfo?.tier === 'couple') {
        await issue(partner);
      } else {
        const info = await lookupKey(key, user.uid);
        if (info.tier === 'couple' && !info.redeemedBy) {
          setKeyInfo(info);
        } else {
          await issue();
        }
      }
    } catch (err) {
      setError(err.message || 'Your pass wasn’t issued. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const couple = keyInfo?.tier === 'couple';

  return (
    <div className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 pt-8 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20 lg:pt-14">
      <section aria-labelledby="getpass-title">
        <p className="font-narrow text-xl font-bold uppercase text-gold">Hey {firstName}.</p>
        <h1 id="getpass-title" className="display-wide mt-3 text-[clamp(3.2rem,8.5vw,7rem)] text-cream">
          Got your <span className="text-signal">key?</span>
        </h1>
        <p className="mt-5 max-w-prose text-lg leading-relaxed text-cream/85">
          Type the 12-character key the crew sent you. It works once, and it turns into your QR pass on the spot.
        </p>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="on-cream mt-9 rounded-[28px] bg-cream p-7 text-ink shadow-[0_50px_100px_-30px_rgba(0,0,0,0.7)] sm:p-9"
        >
          <label htmlFor="access-key" className="label-light">
            Access key
          </label>
          <input
            id="access-key"
            value={key}
            onChange={handleChange}
            className="field-light font-narrow text-[1.9rem] font-bold uppercase tracking-[0.12em]"
            style={{ fontSize: '1.9rem' }}
            placeholder="ABCD-EFGH-JKMN"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            aria-invalid={error ? 'true' : undefined}
            aria-describedby="key-help"
            readOnly={couple}
          />
          <p id="key-help" className="mt-2 text-sm text-ink-faint">
            Dashes and spaces don’t matter.
          </p>

          {couple && (
            <div className="mt-6 rounded-2xl bg-gold/25 p-5">
              <p className="font-narrow text-xl font-bold uppercase">Couple pass. Nice.</p>
              <label htmlFor="partner" className="label-light mt-3">
                Who are you bringing? <span className="font-normal text-ink-soft">(optional)</span>
              </label>
              <input id="partner" className="field-light" value={partner} onChange={(e) => setPartner(e.target.value)} maxLength={40} autoComplete="off" autoCapitalize="words" placeholder="Their name" />
              <p className="mt-1.5 text-sm text-ink-soft">It goes on the pass next to yours. One scan lets you both in.</p>
            </div>
          )}

          <label className="mt-6 flex cursor-pointer items-start gap-3 text-[15px] text-ink-soft">
            <input type="checkbox" checked={onWall} onChange={(e) => setOnWall(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF4530]" />
            <span>
              Put my first name on the <span className="font-semibold text-ink">who’s going</span> wall so friends know I’m in.
            </span>
          </label>

          <Notice type="error" className="mt-5">
            {error}
          </Notice>

          <button type="submit" disabled={busy} className="btn btn-signal btn-lg mt-6 w-full sm:w-auto">
            {busy ? <Spinner label="Issuing your pass…" /> : couple ? 'Claim couple pass' : 'Claim my pass'}
          </button>
        </form>
      </section>

      <aside aria-labelledby="nokey-title" className="lg:pt-24">
        <h2 id="nokey-title" className="font-narrow text-3xl font-bold uppercase text-cream">
          No key yet?
        </h2>
        <div role="tablist" aria-label="Pass type" className="mt-5 grid grid-cols-2 gap-2">
          {['single', 'couple'].map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={buyTier === t}
              onClick={() => setBuyTier(t)}
              className={`rounded-2xl border-2 px-4 py-3 text-left transition-colors ${buyTier === t ? 'border-signal bg-signal/10' : 'border-night-line hover:border-mist/50'}`}
            >
              <span className="block text-sm font-bold text-mist">{t === 'couple' ? 'Couple' : 'Solo'}</span>
              <span className="font-narrow text-2xl font-bold text-cream">{formatTierPrice(event, t)}</span>
            </button>
          ))}
        </div>
        <div className="mt-6">
          <BuyOptions event={event} tier={buyTier} tone="dark" />
        </div>
      </aside>
    </div>
  );
};

export default GetPass;

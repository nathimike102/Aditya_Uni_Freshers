import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Check, Copy, Download, Search } from 'lucide-react';
import { createKeys, setKeyActive } from '../../lib/db';
import { formatDateTime, formatTierPrice } from '../../lib/event';
import { downloadText, formatKey, toCsv } from '../../lib/keys';
import { copyText } from '../../utils/ticketUtils';
import Notice from '../../components/ui/Notice';
import Spinner from '../../components/ui/Spinner';

const statusOf = (k) => {
  if (k.redeemedBy) return 'redeemed';
  if (k.isActive === false) return 'cancelled';
  if (k.expiresAt && k.expiresAt < Date.now()) return 'expired';
  return 'unused';
};

const STATUS_TAG = {
  unused: 'bg-cream/10 text-cream',
  redeemed: 'bg-gold/15 text-gold',
  cancelled: 'bg-signal/15 text-[#FFB4AB]',
  expired: 'bg-white/5 text-mist',
};

const FILTERS = [
  ['all', 'All'],
  ['unused', 'Unused'],
  ['redeemed', 'Redeemed'],
  ['cancelled', 'Cancelled'],
  ['expired', 'Expired'],
];

const CopyButton = ({ text, label }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
      className="inline-flex h-8 w-8 items-center justify-center rounded text-mist hover:bg-white/5 hover:text-cream"
      aria-label={label}
    >
      {done ? <Check className="h-4 w-4 text-gold" /> : <Copy className="h-4 w-4" />}
    </button>
  );
};

const AccessKeys = () => {
  const { keys, tickets, user, event } = useOutletContext();
  const [count, setCount] = useState(10);
  const [tier, setTier] = useState('single');
  const [freshTier, setFreshTier] = useState('single');
  const [note, setNote] = useState('');
  const [expires, setExpires] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const ticketsById = useMemo(() => Object.fromEntries((tickets || []).map((t) => [t.id, t])), [tickets]);

  const counts = useMemo(() => {
    const c = { all: 0, unused: 0, redeemed: 0, cancelled: 0, expired: 0 };
    (keys || []).forEach((k) => {
      c.all += 1;
      c[statusOf(k)] += 1;
    });
    return c;
  }, [keys]);

  const visible = useMemo(() => {
    const q = query.trim().toUpperCase().replace(/-/g, '');
    return (keys || []).filter((k) => {
      if (filter !== 'all' && statusOf(k) !== filter) return false;
      if (!q) return true;
      return k.code.includes(q) || (k.note || '').toUpperCase().includes(q) || (ticketsById[k.ticketId]?.userName || '').toUpperCase().includes(q);
    });
  }, [keys, filter, query, ticketsById]);

  const generate = async (e) => {
    e.preventDefault();
    setError('');
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 200) {
      setError('Make between 1 and 200 keys at a time.');
      return;
    }
    const expiresAt = expires ? new Date(expires).getTime() : null;
    if (expiresAt && expiresAt < Date.now()) {
      setError('The expiry time is in the past. Pick a later time or leave it empty.');
      return;
    }
    setBusy(true);
    try {
      const codes = await createKeys({ count: n, tier, note: note.trim(), expiresAt, createdBy: user.email });
      setFreshTier(tier);
      setFresh(codes);
    } catch {
      setError('The keys weren’t created. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = (list, name) => {
    const csv = toCsv([
      ['Key', 'Pass', 'Status', 'Note', 'Redeemed by', 'Redeemed at', 'Expires', 'Created'],
      ...list.map((k) => [
        formatKey(k.code),
        k.tier === 'couple' ? 'Couple' : 'Solo',
        statusOf(k),
        k.note || '',
        ticketsById[k.ticketId]?.userName || '',
        k.redeemedAt ? new Date(k.redeemedAt).toISOString() : '',
        k.expiresAt ? new Date(k.expiresAt).toISOString() : '',
        k.createdAt ? new Date(k.createdAt).toISOString() : '',
      ]),
    ]);
    downloadText(name, csv);
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
      <section aria-labelledby="gen-title">
        <h1 id="gen-title" className="font-narrow text-4xl font-bold text-cream">
          Access keys
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-mist">
          Each key works once and turns into one pass. Hand them out when someone pays, by message or on a slip of paper.
        </p>

        <form onSubmit={generate} className="mt-6 space-y-5" noValidate>
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-cream">Pass type</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['single', 'Solo', `${formatTierPrice(event, 'single')} · admits 1`],
                ['couple', 'Couple', `${formatTierPrice(event, 'couple')} · admits 2`],
              ].map(([id, label, sub]) => (
                <label
                  key={id}
                  className={`cursor-pointer rounded-xl border-2 px-4 py-3 transition-colors ${tier === id ? 'border-gold bg-gold/10' : 'border-night-line hover:border-mist/50'}`}
                >
                  <input type="radio" name="tier" value={id} checked={tier === id} onChange={() => setTier(id)} className="sr-only" />
                  <span className="block font-bold text-cream">{label}</span>
                  <span className="text-sm text-mist">{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="count" className="mb-1.5 block text-sm font-medium text-cream">
              How many keys
            </label>
            <input id="count" type="number" min="1" max="200" value={count} onChange={(e) => setCount(e.target.value)} className="field-dark w-32" />
          </div>
          <div>
            <label htmlFor="note" className="mb-1.5 block text-sm font-medium text-cream">
              Note <span className="font-normal text-mist">(optional)</span>
            </label>
            <input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} placeholder="e.g. Sold by Riya, batch 2" className="field-dark" />
            <p className="mt-1.5 text-sm text-mist">Helps you track who sold which keys.</p>
          </div>
          <div>
            <label htmlFor="expires" className="mb-1.5 block text-sm font-medium text-cream">
              Stops working at <span className="font-normal text-mist">(optional)</span>
            </label>
            <input id="expires" type="datetime-local" value={expires} onChange={(e) => setExpires(e.target.value)} className="field-dark" />
          </div>
          <Notice type="error" surface="dark">
            {error}
          </Notice>
          <button type="submit" disabled={busy} className="btn btn-cream">
            {busy ? <Spinner label="Creating…" /> : `Create ${Number(count) > 1 ? `${count} ${tier === 'couple' ? 'couple' : 'solo'} keys` : `${tier === 'couple' ? 'couple' : 'solo'} key`}`}
          </button>
        </form>

        {fresh.length > 0 && (
          <div className="on-cream paper mt-8 rounded-[10px] p-5" role="status">
            <div className="flex items-center justify-between gap-3">
              <p className="font-narrow text-xl font-bold text-ink">
                {fresh.length} new {freshTier === 'couple' ? 'couple' : 'solo'} {fresh.length === 1 ? 'key' : 'keys'}
              </p>
              <button type="button" onClick={() => setFresh([])} className="text-sm text-ink-soft underline underline-offset-4">
                Done
              </button>
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
              {fresh.map((c) => (
                <li key={c} className="font-narrow text-lg font-semibold tracking-[0.1em] text-ink">
                  {formatKey(c)}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => copyText(fresh.map(formatKey).join('\n'))} className="btn btn-ink min-h-[38px] px-4 py-1.5 text-sm">
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy all
              </button>
              <button
                type="button"
                onClick={() => exportCsv(fresh.map((code) => ({ code, tier: freshTier, isActive: true, note })), `semsout-new-keys-${Date.now()}.csv`)}
                className="btn btn-ghost-ink min-h-[38px] px-4 py-1.5 text-sm"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download CSV
              </button>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="list-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="list-title" className="font-narrow text-2xl font-bold text-cream">
            All keys
          </h2>
          <button type="button" onClick={() => exportCsv(visible, `semsout-keys-${new Date().toISOString().slice(0, 10)}.csv`)} disabled={!visible.length} className="btn btn-ghost min-h-[38px] px-4 py-1.5 text-sm">
            <Download className="h-4 w-4" aria-hidden="true" />
            Export
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Filter keys" className="flex flex-wrap gap-1 rounded-full bg-night-deep/70 p-1">
            {FILTERS.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={filter === id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter === id ? 'bg-cream text-night' : 'text-mist hover:text-cream'}`}
              >
                {label} <span className="opacity-70">{counts[id]}</span>
              </button>
            ))}
          </div>
          <label className="relative min-w-[12rem] flex-1">
            <span className="sr-only">Search keys</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Key, note or guest" className="field-dark pl-9" />
          </label>
        </div>

        {!keys ? (
          <p className="mt-6 text-mist">
            <Spinner label="Loading keys…" />
          </p>
        ) : visible.length === 0 ? (
          <p className="mt-6 text-mist">{keys.length === 0 ? 'No keys yet. Create your first batch on the left.' : 'No keys match.'}</p>
        ) : (
          <ul className="mt-4 divide-y divide-night-line/40">
            {visible.slice(0, 300).map((k) => {
              const status = statusOf(k);
              const guest = ticketsById[k.ticketId];
              return (
                <li key={k.code} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className={`font-narrow text-lg font-semibold tracking-[0.1em] ${status === 'unused' ? 'text-cream' : 'text-mist'}`}>{formatKey(k.code)}</span>
                      <CopyButton text={formatKey(k.code)} label={`Copy key ${formatKey(k.code)}`} />
                    </div>
                    <p className="text-sm text-mist">
                      {status === 'redeemed' ? `${guest?.userName || 'Redeemed'} · ${formatDateTime(k.redeemedAt)}` : k.note || `Created ${formatDateTime(k.createdAt)}`}
                      {status === 'unused' && k.expiresAt ? ` · until ${formatDateTime(k.expiresAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`tag ${k.tier === 'couple' ? 'bg-gold text-ink' : 'bg-white/10 text-cream'}`}>{k.tier === 'couple' ? 'Couple' : 'Solo'}</span>
                    <span className={`tag capitalize ${STATUS_TAG[status]}`}>{status}</span>
                    {status === 'unused' && (
                      <button type="button" onClick={() => setKeyActive(k.code, false)} className="rounded px-2 py-1 text-sm text-mist hover:text-cream">
                        Cancel
                      </button>
                    )}
                    {status === 'cancelled' && (
                      <button type="button" onClick={() => setKeyActive(k.code, true)} className="rounded px-2 py-1 text-sm text-mist hover:text-cream">
                        Restore
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {visible.length > 300 && <p className="mt-3 text-sm text-mist">Showing the newest 300. Search or export to see the rest.</p>}
      </section>
    </div>
  );
};

export default AccessKeys;

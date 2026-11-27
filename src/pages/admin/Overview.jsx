import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { daysUntil, formatClock, formatDateTime, formatEventDate, formatMoney, tierPrice } from '../../lib/event';
import { downloadText, shortTicketId, toCsv } from '../../lib/keys';
import Spinner from '../../components/ui/Spinner';

const Stat = ({ label, value, note }) => (
  <div className="border-b border-night-line/70 py-4 sm:border-b-0 sm:border-r sm:px-6 sm:first:pl-0 sm:last:border-r-0">
    <dt className="text-sm text-mist">{label}</dt>
    <dd className="mt-1 font-narrow text-4xl font-bold text-cream">{value}</dd>
    {note && <dd className="mt-0.5 text-sm text-mist">{note}</dd>}
  </div>
);

const lastNDays = (n) => {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }
  return days;
};

const Overview = () => {
  const { tickets, keys, profiles, event } = useOutletContext();
  const [query, setQuery] = useState('');

  const stats = useMemo(() => {
    if (!tickets || !keys) return null;
    const admits = (t) => t.admits || 1;
    const people = tickets.reduce((n, t) => n + admits(t), 0);
    const peopleIn = tickets.filter((t) => t.isScanned).reduce((n, t) => n + admits(t), 0);
    const couples = tickets.filter((t) => t.tier === 'couple').length;
    const solos = tickets.length - couples;
    const revenue = solos * tierPrice(event, 'single') + couples * tierPrice(event, 'couple');
    const unused = keys.filter((k) => !k.redeemedBy && k.isActive !== false && !(k.expiresAt && k.expiresAt < Date.now())).length;
    return { issued: tickets.length, people, peopleIn, couples, solos, revenue, unused, keysTotal: keys.length };
  }, [tickets, keys, event]);

  const perDay = useMemo(() => {
    if (!tickets) return [];
    return lastNDays(14).map((d) => {
      const next = new Date(d);
      next.setDate(d.getDate() + 1);
      const count = tickets.filter((t) => t.createdAt >= d.getTime() && t.createdAt < next.getTime()).length;
      return { d, count };
    });
  }, [tickets]);

  const rows = useMemo(() => {
    if (!tickets) return [];
    const q = query.trim().toLowerCase();
    return tickets
      .map((t) => ({ ...t, email: profiles[t.userId]?.email || '' }))
      .filter(
        (t) =>
          !q ||
          t.userName?.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          shortTicketId(t.id).toLowerCase().startsWith(q),
      );
  }, [tickets, profiles, query]);

  if (!stats) {
    return (
      <p className="text-mist">
        <Spinner label="Loading guest list…" />
      </p>
    );
  }

  const max = Math.max(1, ...perDay.map((p) => p.count));
  const days = daysUntil(event);
  const pct = stats.people ? Math.round((stats.peopleIn / stats.people) * 100) : 0;
  const capacity = Number(event.capacity) || 0;
  const soldPct = capacity ? Math.min(100, Math.round((stats.people / capacity) * 100)) : 0;

  const exportCsv = () => {
    const csv = toCsv([
      ['Name', 'Plus one', 'Pass type', 'Email', 'Pass', 'Issued', 'Checked in', 'Checked in by'],
      ...rows.map((t) => [
        t.userName,
        t.partnerName || '',
        t.tier === 'couple' ? 'Couple' : 'Solo',
        t.email,
        shortTicketId(t.id),
        t.createdAt ? new Date(t.createdAt).toISOString() : '',
        t.scannedAt ? new Date(t.scannedAt).toISOString() : '',
        t.scannedBy || '',
      ]),
    ]);
    downloadText(`semsout-guest-list-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <div>
      <h1 className="font-narrow text-4xl font-bold text-cream">{event.name}</h1>
      <p className="mt-1 text-mist">
        {formatEventDate(event)}
        {days != null && days > 0 && `, in ${days} ${days === 1 ? 'day' : 'days'}`}
        {days === 0 && ', tonight'}
      </p>

      <dl className="mt-8 grid grid-cols-1 border-y border-night-line/70 sm:grid-cols-4">
        <Stat label="People coming" value={stats.people} note={capacity ? `${soldPct}% of ${capacity} capacity` : `${stats.issued} passes`} />
        <Stat label="Through the door" value={stats.peopleIn} note={stats.people ? `${pct}% arrived` : null} />
        <Stat label="Solo / couple passes" value={`${stats.solos} / ${stats.couples}`} />
        <Stat label="Takings (est.)" value={formatMoney(stats.revenue, event.currency)} note={`${stats.unused} unused keys out`} />
      </dl>

      <div className="mt-5 space-y-2" aria-hidden="true">
        {capacity > 0 && (
          <div className="h-2 overflow-hidden rounded-full bg-night-deep">
            <div className="h-full rounded-full bg-gradient-to-r from-signal to-gold transition-[width] duration-500" style={{ width: `${soldPct}%` }} />
          </div>
        )}
      </div>

      <section aria-labelledby="perday-title" className="mt-12">
        <h2 id="perday-title" className="font-narrow text-2xl font-bold text-cream">
          Passes issued, last 14 days
        </h2>
        <div className="mt-5 flex h-36 items-end gap-1.5 sm:gap-2" role="img" aria-label={`Passes per day: ${perDay.map((p) => p.count).join(', ')}`}>
          {perDay.map(({ d, count }) => (
            <div key={d.toISOString()} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              {count > 0 && <span className="text-xs text-mist">{count}</span>}
              <div className="w-full rounded-t-sm bg-cream/80" style={{ height: `${(count / max) * 100}%`, minHeight: count ? 3 : 1, opacity: count ? 1 : 0.15 }} />
              <span className="text-[11px] text-mist">{d.getDate()}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="guests-title" className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="guests-title" className="font-narrow text-2xl font-bold text-cream">
            Guest list
          </h2>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <label className="relative flex-1 sm:w-72 sm:flex-none">
              <span className="sr-only">Search guests</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" aria-hidden="true" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or pass code" className="field-dark pl-9" />
            </label>
            <button type="button" onClick={exportCsv} disabled={!rows.length} className="btn btn-ghost">
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="mt-8 text-mist">
            {tickets.length === 0 ? 'No passes yet. Create access keys and hand them out to get the list going.' : 'No guests match that search.'}
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="text-sm text-mist">
                <tr className="border-b border-night-line/70">
                  <th className="py-2.5 pr-4 font-medium">Name</th>
                  <th className="py-2.5 pr-4 font-medium">Email</th>
                  <th className="py-2.5 pr-4 font-medium">Pass</th>
                  <th className="py-2.5 pr-4 font-medium">Issued</th>
                  <th className="py-2.5 font-medium">Door</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-night-line/40">
                    <td className="py-3 pr-4 font-medium text-cream">
                      {t.userName}
                      {t.tier === 'couple' && <span className="ml-2 tag bg-gold text-ink">+{t.partnerName ? ` ${t.partnerName}` : '1'}</span>}
                    </td>
                    <td className="py-3 pr-4 text-mist">{t.email || '—'}</td>
                    <td className="py-3 pr-4 font-narrow tracking-wide text-cream">{shortTicketId(t.id)}</td>
                    <td className="py-3 pr-4 text-mist">{formatDateTime(t.createdAt)}</td>
                    <td className="py-3">
                      {t.isScanned ? (
                        <span className="tag bg-gold/15 text-gold">In at {formatClock(t.scannedAt)}</span>
                      ) : (
                        <span className="tag bg-white/5 text-mist">Not yet</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Overview;

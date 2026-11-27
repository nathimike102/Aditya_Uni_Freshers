import { useEffect, useState } from 'react';
import { eventStart } from '../lib/event';

const pad = (n) => String(n).padStart(2, '0');

const Countdown = ({ event, className = '' }) => {
  const target = eventStart(event)?.getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!target) return null;
  const diff = target - now;
  if (diff <= 0) {
    return (
      <p className={`font-narrow text-2xl font-bold uppercase text-gold ${className}`}>
        {diff > -6 * 3600 * 1000 ? 'It’s happening. Right now.' : 'That’s a wrap. See you next semester.'}
      </p>
    );
  }

  const s = Math.floor(diff / 1000);
  const parts = [
    ['days', Math.floor(s / 86400)],
    ['hrs', Math.floor((s % 86400) / 3600)],
    ['min', Math.floor((s % 3600) / 60)],
    ['sec', s % 60],
  ];

  return (
    <div className={`flex items-end gap-3 sm:gap-5 ${className}`} role="timer" aria-label={`${parts[0][1]} days to go`}>
      {parts.map(([label, value]) => (
        <div key={label} className="text-center">
          <div className="font-narrow text-4xl font-bold tabular-nums leading-none text-cream sm:text-5xl">{pad(value)}</div>
          <div className="mt-1 text-[11px] font-semibold text-mist">{label}</div>
        </div>
      ))}
    </div>
  );
};

export default Countdown;

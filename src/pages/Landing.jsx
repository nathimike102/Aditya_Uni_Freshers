import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { useApp } from '../lib/auth';
import { subscribePeopleCount, subscribeWall } from '../lib/db';
import {
  coupleSaving,
  dateStamp,
  formatEventDate,
  formatMoney,
  formatTime,
  formatTierPrice,
  lineupItems,
  weekday,
} from '../lib/event';
import { SiteFooter, SiteHeader } from '../components/SiteShell';
import Lasers from '../components/Lasers';
import Marquee from '../components/Marquee';
import Countdown from '../components/Countdown';
import BuySheet from '../components/BuySheet';

const SOCIAL_PROOF_MIN = 25; // below this, a headcount hurts more than it helps

const Hero = ({ event, people, onBuy }) => {
  const capacity = Number(event.capacity) || 0;
  const left = capacity ? Math.max(0, capacity - people) : null;
  const pct = capacity ? Math.min(100, Math.round((people / capacity) * 100)) : 0;
  const showProof = people >= SOCIAL_PROOF_MIN;

  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-night">
      <Lasers />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night to-transparent" />
      <SiteHeader overlay />

      <div className="hero-rise relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pb-14 pt-24 sm:px-8">
        <p className="inline-flex w-fit -rotate-2 items-center gap-2 rounded-full bg-gold px-4 py-1.5 text-sm font-black uppercase tracking-[0.04em] text-ink">
          {event.headline || 'The biggest night of the year.'}
        </p>

        <h1 id="hero-title" className="display-wide mt-6 text-[19vw] text-cream sm:text-[clamp(4rem,13.5vw,14.5rem)]">
          Sem’s
          <br />
          <span className="text-signal">out.</span>
        </h1>

        <div className="mt-6 grid gap-6 lg:grid-cols-[auto_1fr] lg:items-end lg:gap-14">
          <div className="flex items-end gap-5">
            <p className="display-wide outline-type text-[clamp(3.5rem,9vw,7.5rem)] text-gold" aria-label={formatEventDate(event)}>
              {dateStamp(event)}
            </p>
            <p className="pb-2 font-narrow text-xl font-bold uppercase leading-tight text-cream sm:text-2xl">
              {weekday(event)}
              <br />
              <span className="text-mist">Doors {formatTime(event.startTime)}</span>
            </p>
          </div>
          <p className="max-w-prose text-lg leading-relaxed text-cream/85 sm:text-xl">{event.description}</p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => onBuy('single')} className="btn btn-signal btn-lg">
            Get your pass · {formatTierPrice(event, 'single')}
          </button>
          <button type="button" onClick={() => onBuy('couple')} className="btn btn-ghost btn-lg">
            Couple pass · {formatTierPrice(event, 'couple')}
          </button>
        </div>

        <div className="mt-9 flex flex-wrap items-end gap-x-12 gap-y-6">
          <Countdown event={event} />
          {showProof && (
            <div className="min-w-[240px] flex-1 sm:max-w-sm">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-cream">
                <span className="live-dot h-2.5 w-2.5 rounded-full bg-signal" aria-hidden="true" />
                {people} people are in
                {left != null && <span className="text-mist">· {left > 0 ? `${left} spots left` : 'sold out'}</span>}
              </p>
              {capacity > 0 && (
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <div className="h-full rounded-full bg-gradient-to-r from-signal to-gold" style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const Lineup = ({ event }) => {
  const items = lineupItems(event);
  if (!items.length) return null;
  return (
    <section id="lineup" aria-labelledby="lineup-title" className="on-cream scroll-mt-4 bg-cream px-5 py-24 text-night sm:px-8 sm:py-32">
      <div className="mx-auto max-w-6xl text-center">
        <h2 id="lineup-title" className="font-narrow text-lg font-bold uppercase tracking-[0.1em] text-signal">
          On the night
        </h2>
        <ul className="mt-8 space-y-1 sm:space-y-2">
          {items.map((item, i) => (
            <li
              key={item}
              className={`display-wide leading-[0.95] ${i === 0 ? 'text-[clamp(2.6rem,8vw,7rem)] text-night' : i < 3 ? 'text-[clamp(1.9rem,5.2vw,4.6rem)] text-night' : 'text-[clamp(1.4rem,3.6vw,3rem)] text-ink-soft'}`}
            >
              {item}
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-12 max-w-prose text-lg text-ink-soft">
          {formatEventDate(event)} · Doors {formatTime(event.startTime)} · {event.venue}. {event.venueNote}
        </p>
      </div>
    </section>
  );
};

const PassCard = ({ event, tier, onBuy }) => {
  const couple = tier === 'couple';
  const saving = coupleSaving(event);
  const perks = couple
    ? ['Entry for two on one QR pass', 'Both names on the pass', 'Walk in together, one scan']
    : ['Entry for one', 'QR pass with your name on it', 'Save it to your phone or print it'];
  return (
    <article
      className={`relative flex flex-col rounded-[28px] p-7 sm:p-9 ${
        couple ? 'bg-night text-cream shadow-[0_40px_80px_-30px_rgba(22,10,38,0.9)]' : 'on-cream bg-cream text-ink'
      }`}
    >
      {couple && saving > 0 && (
        <p className="absolute -top-4 right-6 rotate-3 rounded-full bg-gold px-4 py-1.5 text-sm font-black uppercase text-ink">
          Save {formatMoney(saving, event.currency)}
        </p>
      )}
      <h3 className="font-narrow text-2xl font-bold uppercase">{couple ? 'Couple' : 'Solo'}</h3>
      <p className="mt-4 flex items-baseline gap-2">
        <span className="display-wide text-[clamp(3.5rem,8vw,5.5rem)]">{formatTierPrice(event, tier)}</span>
        <span className={couple ? 'text-mist' : 'text-ink-soft'}>{couple ? 'for two' : 'per person'}</span>
      </p>
      <ul className="mt-6 space-y-2.5">
        {perks.map((p) => (
          <li key={p} className="flex items-start gap-2.5 text-[16px]">
            <Check className={`mt-0.5 h-5 w-5 shrink-0 ${couple ? 'text-gold' : 'text-signal'}`} aria-hidden="true" />
            {p}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onBuy(tier)} className={`btn btn-lg mt-8 w-full ${couple ? 'btn-gold' : 'btn-ink'}`}>
        Get {couple ? 'a couple' : 'a solo'} pass
      </button>
    </article>
  );
};

const Passes = ({ event, onBuy }) => (
  <section id="passes" aria-labelledby="passes-title" className="scroll-mt-4 bg-signal px-5 py-24 sm:px-8 sm:py-32">
    <div className="mx-auto max-w-5xl">
      <h2 id="passes-title" className="display-wide text-center text-[clamp(3rem,10vw,8rem)] text-night">
        Pick your pass
      </h2>
      <p className="mx-auto mt-5 max-w-prose text-center text-lg font-semibold text-night/80">
        Passes are sold online only, before the night. There’s no cash at the door, and when they’re gone, they’re gone.
      </p>
      <div className="mt-14 grid gap-6 md:grid-cols-2 md:gap-8">
        <PassCard event={event} tier="single" onBuy={onBuy} />
        <PassCard event={event} tier="couple" onBuy={onBuy} />
      </div>
      <p className="mt-8 text-center text-[15px] font-semibold text-night/80">
        Already paid and got a key?{' '}
        <Link to="/pass" className="text-night underline decoration-night/40 underline-offset-4 hover:decoration-night">
          Claim your pass
        </Link>
      </p>
    </div>
  </section>
);

const HowItWorks = () => (
  <section aria-labelledby="how-title" className="bg-night px-5 py-24 sm:px-8">
    <div className="mx-auto max-w-6xl">
      <h2 id="how-title" className="font-narrow text-4xl font-bold uppercase text-cream sm:text-5xl">
        Three steps to the dance floor
      </h2>
      <ol className="mt-12 grid gap-10 md:grid-cols-3">
        {[
          ['Pay the crew', 'Tap a pass, pay by UPI, and send the screenshot on WhatsApp.'],
          ['Get your key', 'The crew replies with a 12-character access key. It works once.'],
          ['Claim your pass', 'Sign in, enter the key, and your QR pass appears. Show it at the door.'],
        ].map(([title, body], i) => (
          <li key={title} className="border-t-2 border-signal pt-5">
            <p className="display-wide text-6xl text-signal">{i + 1}</p>
            <h3 className="mt-4 text-xl font-bold text-cream">{title}</h3>
            <p className="mt-2 text-[17px] leading-relaxed text-mist">{body}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

const Wall = ({ names }) => {
  if (names.length < 6) return null;
  return (
    <section aria-labelledby="wall-title" className="border-y border-night-line bg-night-deep py-14">
      <h2 id="wall-title" className="px-5 text-center font-narrow text-lg font-bold uppercase tracking-[0.1em] text-gold">
        Who’s going
      </h2>
      <Marquee
        items={names.map((n) => (n.tier === 'couple' ? `${n.name} +1` : n.name))}
        duration={Math.max(30, names.length * 3)}
        className="mt-6 font-narrow text-4xl font-bold uppercase text-cream sm:text-5xl"
      />
    </section>
  );
};

const FAQ = ({ event }) => {
  const faqs = [
    ['Can I buy a pass at the door?', 'No. Passes are only sold online before the night, so the door moves fast and we never go over capacity.'],
    ['How does the couple pass work?', `One ${formatTierPrice(event, 'couple')} pass admits two people together on one QR code. Add your plus one’s name when you claim it.`],
    ['Where is it?', `${event.venue}. ${event.venueNote}`],
    ['What should I wear?', event.dressCode],
    ['Do I need ID?', 'Bring your student ID. The door may ask to see it with your pass.'],
    ['Can I get a refund?', 'Passes are non-refundable, but you can hand an unused key to a friend before they claim it.'],
  ].filter(([, a]) => a);
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-4 bg-night px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <h2 id="faq-title" className="font-narrow text-4xl font-bold uppercase text-cream sm:text-5xl">
          Good questions
        </h2>
        <div className="mt-10 divide-y divide-night-line border-y border-night-line">
          {faqs.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-6 text-lg font-bold text-cream">
                {q}
                <Plus className="faq-plus h-5 w-5 shrink-0 text-signal transition-transform" aria-hidden="true" />
              </summary>
              <p className="mt-3 max-w-prose text-[17px] leading-relaxed text-mist">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

const FinalCall = ({ event, onBuy }) => (
  <section aria-labelledby="final-title" className="relative isolate overflow-hidden bg-night px-5 py-28 text-center sm:px-8 sm:py-36">
    <Lasers intensity={0.7} />
    <div className="relative z-10 mx-auto max-w-6xl">
      <h2 id="final-title" className="display-wide text-[clamp(2.4rem,7.6vw,7.5rem)] text-cream">
        See you on
        <br />
        the floor.
      </h2>
      <p className="mt-6 font-narrow text-2xl font-bold uppercase text-gold">
        {weekday(event)} {dateStamp(event)} · {formatTime(event.startTime)}
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => onBuy('single')} className="btn btn-signal btn-lg">
          Solo · {formatTierPrice(event, 'single')}
        </button>
        <button type="button" onClick={() => onBuy('couple')} className="btn btn-gold btn-lg">
          Couple · {formatTierPrice(event, 'couple')}
        </button>
      </div>
    </div>
  </section>
);

const Landing = () => {
  const { event } = useApp();
  const [people, setPeople] = useState(0);
  const [wall, setWall] = useState([]);
  const [buying, setBuying] = useState(null);

  useEffect(() => subscribePeopleCount(setPeople), []);
  useEffect(() => subscribeWall(setWall), []);

  const marqueeItems = [`${weekday(event)} ${dateStamp(event)}`, ...lineupItems(event), event.headline].filter(Boolean);

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden">
      <main className="flex-1">
        <Hero event={event} people={people} onBuy={setBuying} />
        <Marquee items={marqueeItems} className="-rotate-1 scale-[1.02] bg-signal py-4 font-narrow text-2xl font-bold uppercase text-night sm:text-3xl" />
        <Lineup event={event} />
        <Wall names={wall} />
        <Passes event={event} onBuy={setBuying} />
        <HowItWorks />
        <FAQ event={event} />
        <FinalCall event={event} onBuy={setBuying} />
      </main>
      <SiteFooter />
      {buying && <BuySheet event={event} tier={buying} onClose={() => setBuying(null)} />}
    </div>
  );
};

export default Landing;

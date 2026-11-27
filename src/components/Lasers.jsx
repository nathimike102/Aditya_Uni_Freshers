// Stage lasers fanning up from below the fold. Pure CSS; frozen when reduced motion is on.
const BEAMS = [
  { c: '#FF4530', from: -38, to: 12, dur: 7, delay: -2 },
  { c: '#FFC83D', from: 28, to: -18, dur: 9, delay: -5 },
  { c: '#FF4530', from: -8, to: 34, dur: 11, delay: -1 },
  { c: '#FF7A66', from: 44, to: -6, dur: 8, delay: -6 },
  { c: '#FFC83D', from: -50, to: -14, dur: 10, delay: -3 },
  { c: '#B9A9D9', from: 16, to: 52, dur: 12, delay: -8 },
];

const Lasers = ({ intensity = 1, className = '' }) => (
  <div aria-hidden="true" className={`laser-stage ${className}`} style={{ opacity: intensity }}>
    <div className="absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(60%_70%_at_50%_100%,rgba(255,69,48,0.35),transparent_70%)]" />
    {BEAMS.map((b, i) => (
      <span
        key={i}
        className="laser"
        style={{
          background: `linear-gradient(to top, ${b.c}, ${b.c}cc 40%, transparent)`,
          '--from': `${b.from}deg`,
          '--to': `${b.to}deg`,
          '--dur': `${b.dur}s`,
          '--delay': `${b.delay}s`,
        }}
      />
    ))}
  </div>
);

export default Lasers;

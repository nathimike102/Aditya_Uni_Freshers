const Marquee = ({ items, className = '', duration = 40, separator = '✦' }) => {
  if (!items?.length) return null;
  const row = (hidden) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <span key={i} className="flex items-center">
          <span className="whitespace-nowrap px-6">{item}</span>
          <span className="opacity-60" aria-hidden="true">
            {separator}
          </span>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`overflow-hidden ${className}`}>
      <div className="marquee" style={{ '--marquee-dur': `${duration}s` }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
};

export default Marquee;

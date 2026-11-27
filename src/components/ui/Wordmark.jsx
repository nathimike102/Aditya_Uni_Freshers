import { Link } from 'react-router-dom';
import { BRAND } from '../../brand';

const Wordmark = ({ to = '/', className = '' }) => {
  const content = (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className="display-wide text-[1.35rem] text-cream">{BRAND.name}</span>
      <span className="text-sm font-black text-gold">{BRAND.edition}</span>
    </span>
  );
  if (!to) return content;
  return (
    <Link to={to} className="inline-flex rounded-sm" aria-label={`${BRAND.fullName} home`}>
      {content}
    </Link>
  );
};

export default Wordmark;

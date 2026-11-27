import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const STYLES = {
  error: { icon: AlertCircle, paper: 'bg-signal/10 text-signal-dark', dark: 'bg-signal/15 text-[#FFB4AB]' },
  success: { icon: CheckCircle2, paper: 'bg-night/10 text-night', dark: 'bg-cream/10 text-cream' },
  info: { icon: Info, paper: 'bg-ink/5 text-ink-soft', dark: 'bg-white/5 text-mist' },
};

const Notice = ({ type = 'info', surface = 'paper', children, className = '' }) => {
  if (!children) return null;
  const style = STYLES[type] || STYLES.info;
  const Icon = style.icon;
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-md px-3.5 py-3 text-[15px] leading-snug ${style[surface]} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
};

export default Notice;

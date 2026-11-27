import { DEFAULT_EVENT, TIERS } from '../brand';

export const CURRENCIES = [
  { code: 'INR', label: 'Indian rupee (₹)' },
  { code: 'USD', label: 'US dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British pound (£)' },
  { code: 'ZAR', label: 'South African rand (R)' },
  { code: 'NGN', label: 'Nigerian naira (₦)' },
  { code: 'KES', label: 'Kenyan shilling (KSh)' },
];

export const withDefaults = (event) => {
  const merged = { ...DEFAULT_EVENT, ...(event || {}) };
  // Older events stored a single `price`.
  if (event && event.priceSingle == null && event.price != null) merged.priceSingle = Number(event.price);
  return merged;
};

const toDate = (isoDate, time = '00:00') => {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, hh || 0, mm || 0);
};

export const eventStart = (event) => toDate(event?.date, event?.startTime);

export const formatEventDate = (event, style = 'long') => {
  const date = toDate(event?.date);
  if (!date) return event?.date || 'Date to be announced';
  return date.toLocaleDateString('en-GB', {
    weekday: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
  });
};

/** "12.12" style date stamp for poster typography. */
export const dateStamp = (event) => {
  const date = toDate(event?.date);
  if (!date) return '';
  return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export const weekday = (event) => toDate(event?.date)?.toLocaleDateString('en-GB', { weekday: 'long' }) || '';

export const formatTime = (time) => {
  if (!time) return '';
  const [hh, mm] = time.split(':').map(Number);
  const d = new Date(2000, 0, 1, hh || 0, mm || 0);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: mm ? '2-digit' : undefined });
};

export const formatTimeRange = (event) => {
  if (!event?.startTime) return 'Time to be announced';
  if (!event.endTime) return formatTime(event.startTime);
  return `${formatTime(event.startTime)} – ${formatTime(event.endTime)}`;
};

export const formatMoney = (amount, currency = 'INR') => {
  const n = Number(amount);
  if (!Number.isFinite(n) || n === 0) return 'Free';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);
  } catch {
    return `${currency} ${n}`;
  }
};

export const tierPrice = (event, tier) => Number(event?.[TIERS[tier]?.priceKey]) || 0;

export const formatTierPrice = (event, tier) => formatMoney(tierPrice(event, tier), event?.currency);

/** How much a couple saves versus two solo passes (0 if no saving). */
export const coupleSaving = (event) => Math.max(0, tierPrice(event, 'single') * 2 - tierPrice(event, 'couple'));

/** @deprecated kept for older call sites: the solo price. */
export const formatPrice = (event) => formatTierPrice(event, 'single');

export const lineupItems = (event) =>
  (event?.lineup || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export const formatDateTime = (ms) => {
  if (!ms) return '';
  return new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

export const formatClock = (ms) =>
  ms ? new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';

/** Whole days from today until the event (0 = today, negative = past). */
export const daysUntil = (event) => {
  const start = toDate(event?.date);
  if (!start) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((start - today) / 86400000);
};

const digitsOnly = (s) => (s || '').replace(/[^\d]/g, '');

/** wa.me link with a pre-filled message, or null if no number is configured. */
export const whatsappLink = (event, text) => {
  const n = digitsOnly(event?.whatsapp);
  if (!n) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};

/** UPI deep link that opens GPay / PhonePe / Paytm with the amount filled in. */
export const upiLink = (event, tier) => {
  if (!event?.upiId) return null;
  const params = new URLSearchParams({
    pa: event.upiId,
    pn: event.upiName || event.organiser || "Sem's Out",
    am: String(tierPrice(event, tier)),
    cu: event.currency || 'INR',
    tn: `${event.name} ${TIERS[tier].label} pass`,
  });
  return `upi://pay?${params.toString()}`;
};

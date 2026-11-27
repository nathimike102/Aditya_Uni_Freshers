// 32 characters with no look-alikes (no 0/O, 1/I), so keys read cleanly off a screen or a slip of paper.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const KEY_LENGTH = 12;

export const generateKeyCode = () => {
  const bytes = new Uint8Array(KEY_LENGTH);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ALPHABET[b & 31];
  return out;
};

/** Accepts "abcd-efgh-jkmn", "ABCD EFGH JKMN" etc. and returns the stored form. */
export const normalizeKey = (input) => (input || '').toUpperCase().replace(/[^A-Z0-9_]/g, '');

export const formatKey = (code) => (code || '').replace(/(.{4})(?=.)/g, '$1-');

export const shortTicketId = (id) => (id || '').replace(/-/g, '').slice(0, 8).toUpperCase();

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** Pulls a ticket id out of whatever a QR code contained: a verify URL or a bare id. */
export const extractTicketId = (text) => {
  const match = (text || '').match(UUID_RE);
  return match ? match[0].toLowerCase() : null;
};

export const toCsv = (rows) =>
  rows
    .map((row) =>
      row
        .map((cell) => {
          const value = cell == null ? '' : String(cell);
          return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
        })
        .join(','),
    )
    .join('\n');

export const downloadText = (filename, text, type = 'text/csv') => {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

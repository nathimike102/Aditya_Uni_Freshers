import {
  ref,
  get,
  set,
  update,
  onValue,
  runTransaction,
  serverTimestamp,
  increment,
  query,
  orderByChild,
  limitToLast,
} from 'firebase/database';
import { v4 as uuidv4 } from 'uuid';
import { database } from '../firebase';
import { generateKeyCode, normalizeKey } from './keys';
import { withDefaults } from './event';
import { TIERS } from '../brand';

const r = (path) => ref(database, path);

const valuesOf = (snapshot) => {
  if (!snapshot.exists()) return [];
  const data = snapshot.val();
  return Object.keys(data).map((key) => ({ ...data[key], key }));
};

export class AppError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.code = code;
    Object.assign(this, extra);
  }
}

/* ---------------- Event ---------------- */

export const getEvent = async () => {
  try {
    const snap = await get(r('event'));
    return withDefaults(snap.val());
  } catch {
    return withDefaults(null);
  }
};

export const subscribeEvent = (callback) =>
  onValue(
    r('event'),
    (snap) => callback(withDefaults(snap.val())),
    () => callback(withDefaults(null)),
  );

export const saveEvent = (event) => {
  const { price, updatedAt, ...rest } = event;
  return set(r('event'), {
    ...rest,
    priceSingle: Number(event.priceSingle) || 0,
    priceCouple: Number(event.priceCouple) || 0,
    capacity: Number(event.capacity) || 0,
    updatedAt: serverTimestamp(),
  });
};

/* ---------------- Users ---------------- */

export const checkIsAdmin = async (uid) => {
  try {
    const snap = await get(r(`admins/${uid}`));
    return snap.val() === true;
  } catch {
    return false;
  }
};

export const getProfile = async (uid) => {
  try {
    const snap = await get(r(`userProfiles/${uid}`));
    return snap.val();
  } catch {
    return null;
  }
};

export const saveProfile = async (uid, { displayName, email }) => {
  const existing = await getProfile(uid);
  const now = Date.now();
  const profile = {
    ...(existing || {}),
    displayName: (displayName || existing?.displayName || email?.split('@')[0] || 'Guest').slice(0, 60),
    email: email || existing?.email || '',
    createdAt: existing?.createdAt || now,
    lastLoginAt: now,
  };
  await set(r(`userProfiles/${uid}`), profile);
  return profile;
};

/* ---------------- Tickets ---------------- */

export const getTicket = async (ticketId) => {
  const snap = await get(r(`tickets/${ticketId}`));
  return snap.exists() ? snap.val() : null;
};

export const getMyTicket = async (uid) => {
  const snap = await get(r(`userTickets/${uid}`));
  if (!snap.exists()) return null;
  const [ticketId] = Object.keys(snap.val());
  return getTicket(ticketId);
};

export const subscribeTicket = (ticketId, callback) =>
  onValue(r(`tickets/${ticketId}`), (snap) => callback(snap.exists() ? snap.val() : null));

/**
 * Checks a key before redeeming it so the form can ask for a partner's name on
 * couple keys. Returns the key (with its tier) or throws an AppError.
 */
export const lookupKey = async (rawKey, uid) => {
  const code = normalizeKey(rawKey);
  if (code.length < 8) {
    throw new AppError('too-short', 'That key is too short. Keys are 12 letters and numbers.');
  }
  let keyData;
  try {
    const snap = await get(r(`accessKeys/${code}`));
    keyData = snap.val();
  } catch {
    keyData = null;
  }
  if (!keyData) {
    throw new AppError('not-found', 'We couldn’t find that key. Check it against the one you were sent and try again.');
  }
  if (keyData.redeemedBy && keyData.redeemedBy !== uid) {
    throw new AppError('used', 'This key has already been used. Each key works once. Message the crew member who sent it.');
  }
  if (!keyData.redeemedBy && keyData.isActive === false) {
    throw new AppError('revoked', 'This key has been cancelled by the organisers.');
  }
  if (!keyData.redeemedBy && keyData.expiresAt && keyData.expiresAt < Date.now()) {
    throw new AppError('expired', 'This key has expired. Ask the crew for a new one.');
  }
  return { ...keyData, code, tier: keyData.tier === 'couple' ? 'couple' : 'single' };
};

/** First name + last initial, for the public "who's going" wall. */
const wallName = (name) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Someone';
  const first = parts[0].slice(0, 18);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1][0].toUpperCase()}.` : first;
};

/**
 * Redeems a single-use access key and issues the pass in one atomic write.
 * The database rules reject the write if the key is unknown, revoked, expired,
 * already redeemed, the tier doesn't match the key, or this account already
 * holds a pass.
 */
export const redeemKey = async ({ rawKey, user, userName, event, partnerName = '', showOnWall = false }) => {
  const existing = await getMyTicket(user.uid);
  if (existing) return existing;

  const keyData = await lookupKey(rawKey, user.uid);
  const { code, tier } = keyData;
  if (keyData.redeemedBy === user.uid && keyData.ticketId) {
    const mine = await getTicket(keyData.ticketId);
    if (mine) return mine;
  }

  const admits = TIERS[tier].admits;
  const ticketId = uuidv4();
  const ticket = {
    id: ticketId,
    userId: user.uid,
    userName: (userName || 'Guest').slice(0, 60),
    accessKey: code,
    tier,
    admits,
    eventName: event?.name || '',
    createdAt: serverTimestamp(),
    isScanned: false,
    ...(tier === 'couple' && partnerName.trim() ? { partnerName: partnerName.trim().slice(0, 40) } : {}),
  };

  const updates = {
    [`accessKeys/${code}/redeemedBy`]: user.uid,
    [`accessKeys/${code}/redeemedAt`]: serverTimestamp(),
    [`accessKeys/${code}/ticketId`]: ticketId,
    [`tickets/${ticketId}`]: ticket,
    [`userTickets/${user.uid}/${ticketId}`]: true,
    'stats/people': increment(admits),
  };
  if (showOnWall) {
    updates[`wall/${ticketId}`] = { name: wallName(userName), tier, at: serverTimestamp() };
  }

  try {
    await update(r('/'), updates);
  } catch (error) {
    if (String(error?.code || error?.message).toLowerCase().includes('permission')) {
      throw new AppError('used', 'Someone redeemed this key a moment before you. Ask the organiser who gave it to you.');
    }
    throw new AppError('network', 'Your pass wasn’t issued. Check your connection and try again.');
  }

  return getTicket(ticketId);
};

/* ---------------- Admin ---------------- */

export const subscribeTickets = (callback, onError) =>
  onValue(
    r('tickets'),
    (snap) => callback(valuesOf(snap).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))),
    onError,
  );

export const subscribeKeys = (callback, onError) =>
  onValue(
    r('accessKeys'),
    (snap) => callback(valuesOf(snap).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))),
    onError,
  );

export const getProfiles = async () => {
  const snap = await get(r('userProfiles'));
  return snap.val() || {};
};

/* ---------------- Public buzz ---------------- */

/** Live headcount (people, not passes) for the landing page. */
export const subscribePeopleCount = (callback) =>
  onValue(
    r('stats/people'),
    (snap) => callback(Number(snap.val()) || 0),
    () => callback(0),
  );

/** Most recent opt-in names for the "who's going" wall. */
export const subscribeWall = (callback, limit = 40) =>
  onValue(
    query(r('wall'), orderByChild('at'), limitToLast(limit)),
    (snap) => callback(valuesOf(snap).sort((a, b) => (b.at || 0) - (a.at || 0))),
    () => callback([]),
  );

export const createKeys = async ({ count, tier = 'single', expiresAt, note, createdBy }) => {
  const n = Math.max(1, Math.min(500, Number(count) || 1));
  const updates = {};
  const codes = [];
  const now = Date.now();
  for (let i = 0; i < n; i += 1) {
    const code = generateKeyCode();
    codes.push(code);
    updates[`accessKeys/${code}`] = {
      code,
      tier: tier === 'couple' ? 'couple' : 'single',
      isActive: true,
      createdAt: now + i,
      createdBy: createdBy || '',
      note: (note || '').slice(0, 80),
      ...(expiresAt ? { expiresAt } : {}),
    };
  }
  await update(r('/'), updates);
  return codes;
};

export const setKeyActive = (code, isActive) => update(r(`accessKeys/${code}`), { isActive });

/**
 * Marks a ticket as checked in. Runs as a transaction so two door staff
 * scanning the same pass at once can't both let it through.
 */
export const checkInTicket = async (ticketId, adminEmail) => {
  const ticketRef = r(`tickets/${ticketId}`);
  const before = await get(ticketRef);
  if (!before.exists()) {
    throw new AppError('not-found', 'This isn’t a Sem’s Out pass, or it has been deleted.');
  }

  const result = await runTransaction(ticketRef, (current) => {
    if (current === null) return current;
    if (current.isScanned) return undefined;
    return {
      ...current,
      isScanned: true,
      scannedAt: serverTimestamp(),
      scannedBy: adminEmail || 'door',
    };
  });

  const ticket = result.snapshot.val();
  if (!result.committed) {
    throw new AppError('already', 'Already checked in', { ticket });
  }
  return ticket;
};

export const undoCheckIn = (ticketId) =>
  update(r(`tickets/${ticketId}`), { isScanned: false, scannedAt: null, scannedBy: null });

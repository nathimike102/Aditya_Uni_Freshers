// End-to-end checks of the data layer + security rules against the local emulators.
// Run: npm run emulators   then   npm run seed:local && npm run test:flows
// Bundled with esbuild (see package.json) so it exercises the exact app code in src/lib/db.js.
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { ref, get, set, update, serverTimestamp } from 'firebase/database';
import { auth, database } from '../src/firebase';
import { redeemKey, getMyTicket, getTicket, checkInTicket, createKeys, saveProfile, getEvent } from '../src/lib/db';

const results = [];
const check = async (name, fn) => {
  try {
    await fn();
    results.push(['PASS', name]);
  } catch (error) {
    results.push(['FAIL', name, error.message]);
  }
};
const expectDenied = async (promise) => {
  try {
    await promise;
  } catch (error) {
    if (/permission/i.test(error.code || error.message)) return;
    throw new Error(`expected permission denied, got ${error.code || error.message}`);
  }
  throw new Error('expected permission denied, but it succeeded');
};
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const stamp = Date.now();
const signUpAs = async (label) => {
  const email = `${label}-${stamp}@semsout.test`;
  const { user } = await createUserWithEmailAndPassword(auth, email, 'password123');
  await saveProfile(user.uid, { displayName: `${label} Tester`, email });
  return user;
};

// --- Organiser creates keys ---
await signInWithEmailAndPassword(auth, 'organiser@semsout.test', 'organiser123');
const event = await getEvent();
let codes = [];
await check('organiser can create a batch of keys', async () => {
  codes = await createKeys({ count: 4, note: 'test batch', createdBy: 'organiser@semsout.test' });
  assert(codes.length === 4, 'expected 4 codes');
});
const expired = (await createKeys({ count: 1, expiresAt: Date.now() + 1500, createdBy: 'test' }))[0];
const coupleCodes = await createKeys({ count: 2, tier: 'couple', note: 'test couples', createdBy: 'organiser@semsout.test' });
const peopleBefore = (await get(ref(database, 'stats/people'))).val() || 0;
await signOut(auth);

// --- Guest A ---
const a = await signUpAs('alice');
let ticketA;
await check('guest redeems a key (with dashes) and gets a ticket', async () => {
  ticketA = await redeemKey({ rawKey: codes[0].replace(/(.{4})(?=.)/g, '$1-'), user: a, userName: 'Alice Tester', event });
  assert(ticketA?.id && ticketA.userId === a.uid && ticketA.isScanned === false, 'ticket shape wrong');
});
await check('redeeming another key returns the same ticket, second key untouched', async () => {
  const again = await redeemKey({ rawKey: codes[1], user: a, userName: 'Alice Tester', event });
  assert(again.id === ticketA.id, 'a second ticket was issued');
  await signOut(auth);
  await signInWithEmailAndPassword(auth, 'organiser@semsout.test', 'organiser123');
  const k = await get(ref(database, `accessKeys/${codes[1]}/redeemedBy`));
  assert(!k.exists(), 'second key was consumed');
  await signOut(auth);
  await signInWithEmailAndPassword(auth, a.email, 'password123');
});
await check('rules block a second ticket even if the client skips its checks', async () => {
  const tid = '11111111-2222-4333-8444-555555555555';
  await expectDenied(
    update(ref(database), {
      [`accessKeys/${codes[1]}/redeemedBy`]: a.uid,
      [`accessKeys/${codes[1]}/redeemedAt`]: serverTimestamp(),
      [`accessKeys/${codes[1]}/ticketId`]: tid,
      [`tickets/${tid}`]: { id: tid, userId: a.uid, userName: 'Alice', accessKey: codes[1], createdAt: serverTimestamp(), isScanned: false },
      [`userTickets/${a.uid}/${tid}`]: true,
    }),
  );
});
await check('guest cannot mark their own ticket as scanned', () => expectDenied(update(ref(database, `tickets/${ticketA.id}`), { isScanned: true })));
await check('guest cannot list everyone’s tickets', () => expectDenied(get(ref(database, 'tickets'))));
await check('guest cannot list access keys', () => expectDenied(get(ref(database, 'accessKeys'))));
await check('guest cannot mint an access key', () =>
  expectDenied(set(ref(database, 'accessKeys/HACKEDKEY123'), { code: 'HACKEDKEY123', isActive: true, createdAt: 1 })),
);
await check('guest cannot edit the event', () => expectDenied(update(ref(database, 'event'), { price: 0 })));
await check('guest cannot make themselves an organiser', () => expectDenied(set(ref(database, `admins/${a.uid}`), true)));
await check('guest cannot list user profiles', () => expectDenied(get(ref(database, 'userProfiles'))));
await signOut(auth);

// --- Guest B ---
const b = await signUpAs('bob');
await check('a used key is rejected', async () => {
  try {
    await redeemKey({ rawKey: codes[0], user: b, userName: 'Bob', event });
    throw new Error('used key was accepted');
  } catch (e) {
    assert(e.code === 'used', `expected used, got ${e.code}`);
  }
});
await check('rules reject taking over a used key by writing directly', async () => {
  const tid = '22222222-2222-4333-8444-555555555555';
  await expectDenied(
    update(ref(database), {
      [`accessKeys/${codes[0]}/redeemedBy`]: b.uid,
      [`tickets/${tid}`]: { id: tid, userId: b.uid, userName: 'Bob', accessKey: codes[0], createdAt: serverTimestamp(), isScanned: false },
      [`userTickets/${b.uid}/${tid}`]: true,
    }),
  );
});
await check('rules reject a ticket written without redeeming any key', async () => {
  const tid = '33333333-2222-4333-8444-555555555555';
  await expectDenied(
    update(ref(database), {
      [`tickets/${tid}`]: { id: tid, userId: b.uid, userName: 'Bob', accessKey: 'NOPE', createdAt: serverTimestamp(), isScanned: false },
      [`userTickets/${b.uid}/${tid}`]: true,
    }),
  );
});
await check('a made-up key is rejected', async () => {
  try {
    await redeemKey({ rawKey: 'ZZZZ-ZZZZ-ZZZZ', user: b, userName: 'Bob', event });
    throw new Error('fake key accepted');
  } catch (e) {
    assert(e.code === 'not-found', `expected not-found, got ${e.code}`);
  }
});
await new Promise((r) => setTimeout(r, 1800));
await check('an expired key is rejected', async () => {
  try {
    await redeemKey({ rawKey: expired, user: b, userName: 'Bob', event });
    throw new Error('expired key accepted');
  } catch (e) {
    assert(e.code === 'expired', `expected expired, got ${e.code}`);
  }
});
let ticketB;
await check('second guest redeems a fresh key (lowercase input)', async () => {
  ticketB = await redeemKey({ rawKey: codes[2].toLowerCase(), user: b, userName: 'Bob Tester', event });
  assert(ticketB?.userId === b.uid, 'no ticket');
  assert((await getMyTicket(b.uid))?.id === ticketB.id, 'getMyTicket mismatch');
});
await signOut(auth);

// --- Couple pass, headcount, wall ---
const c = await signUpAs('chioma');
let ticketC;
await check('couple key issues one pass that admits 2, with the partner on it', async () => {
  ticketC = await redeemKey({ rawKey: coupleCodes[0], user: c, userName: 'Chioma Tester', event, partnerName: 'Tunde', showOnWall: true });
  assert(ticketC.tier === 'couple' && ticketC.admits === 2 && ticketC.partnerName === 'Tunde', `got ${JSON.stringify(ticketC)}`);
});
await check('headcount went up by 4 (1 + 1 + 2) and is public', async () => {
  await signOut(auth);
  const after = (await get(ref(database, 'stats/people'))).val();
  assert(after === peopleBefore + 4, `expected ${peopleBefore + 4}, got ${after}`);
  await signInWithEmailAndPassword(auth, c.email, 'password123');
});
await check('opt-in wall shows first name + initial only', async () => {
  const w = (await get(ref(database, `wall/${ticketC.id}`))).val();
  assert(w?.name === 'Chioma T.' && w.tier === 'couple', `got ${JSON.stringify(w)}`);
});
await check('guest cannot bump the public headcount on their own', () =>
  expectDenied(update(ref(database), { 'stats/people': peopleBefore + 100 })),
);
await check('guest cannot post a wall entry for someone else’s pass', () =>
  expectDenied(set(ref(database, `wall/${ticketA.id}`), { name: 'Fake N.', tier: 'single', at: serverTimestamp() })),
);
await signOut(auth);
const d = await signUpAs('dayo');
const singleForD = codes[3];
await check('rules reject upgrading a solo key to a couple pass', async () => {
  const tid = '44444444-2222-4333-8444-555555555555';
  await expectDenied(
    update(ref(database), {
      [`accessKeys/${singleForD}/redeemedBy`]: d.uid,
      [`accessKeys/${singleForD}/redeemedAt`]: serverTimestamp(),
      [`accessKeys/${singleForD}/ticketId`]: tid,
      [`tickets/${tid}`]: { id: tid, userId: d.uid, userName: 'Dayo', accessKey: singleForD, tier: 'couple', admits: 2, createdAt: serverTimestamp(), isScanned: false },
      [`userTickets/${d.uid}/${tid}`]: true,
    }),
  );
});
await check('rules reject a solo pass that claims to admit 2', async () => {
  const tid = '55555555-2222-4333-8444-555555555555';
  await expectDenied(
    update(ref(database), {
      [`accessKeys/${singleForD}/redeemedBy`]: d.uid,
      [`accessKeys/${singleForD}/redeemedAt`]: serverTimestamp(),
      [`accessKeys/${singleForD}/ticketId`]: tid,
      [`tickets/${tid}`]: { id: tid, userId: d.uid, userName: 'Dayo', accessKey: singleForD, tier: 'single', admits: 2, createdAt: serverTimestamp(), isScanned: false },
      [`userTickets/${d.uid}/${tid}`]: true,
    }),
  );
});
await check('the same solo key still redeems normally afterwards', async () => {
  const t = await redeemKey({ rawKey: singleForD, user: d, userName: 'Dayo Tester', event });
  assert(t.tier === 'single' && t.admits === 1, `got ${JSON.stringify(t)}`);
});
await signOut(auth);

// --- Public verify page (signed out) ---
await check('anyone with the link can read a single pass', async () => {
  const t = await getTicket(ticketA.id);
  assert(t?.userName === 'Alice Tester', 'could not read ticket publicly');
});
await check('signed-out visitors can read the event', async () => {
  const snap = await get(ref(database, 'event'));
  assert(snap.exists(), 'event not readable');
});
await check('signed-out visitors cannot list tickets', () => expectDenied(get(ref(database, 'tickets'))));

// --- Door ---
await signInWithEmailAndPassword(auth, 'organiser@semsout.test', 'organiser123');
await check('organiser checks a guest in', async () => {
  const t = await checkInTicket(ticketA.id, 'organiser@semsout.test');
  assert(t.isScanned === true && typeof t.scannedAt === 'number', 'not checked in');
});
await check('scanning the same pass twice is refused', async () => {
  try {
    await checkInTicket(ticketA.id, 'organiser@semsout.test');
    throw new Error('double check-in allowed');
  } catch (e) {
    assert(e.code === 'already' && e.ticket?.isScanned, `expected already, got ${e.code}`);
  }
});
await check('two doors scanning the same pass at once: exactly one wins', async () => {
  const outcomes = await Promise.allSettled([checkInTicket(ticketB.id, 'door1'), checkInTicket(ticketB.id, 'door2')]);
  const wins = outcomes.filter((o) => o.status === 'fulfilled').length;
  assert(wins === 1, `expected exactly 1 successful check-in, got ${wins}`);
});
await check('an unknown pass is reported as not found', async () => {
  try {
    await checkInTicket('99999999-9999-4999-8999-999999999999', 'door');
    throw new Error('unknown ticket checked in');
  } catch (e) {
    assert(e.code === 'not-found', `expected not-found, got ${e.code}`);
  }
});
await signOut(auth);

for (const [status, name, err] of results) console.log(`${status === 'PASS' ? '✓' : '✗'} ${name}${err ? `\n    → ${err}` : ''}`);
const failed = results.filter((r) => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

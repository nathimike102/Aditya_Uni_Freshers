// Seeds the local Firebase emulators with an organiser account, the event and a few access keys.
// Usage: npm run emulators   (in one terminal)
//        npm run seed:local  (in another)
const NS = 'demo-semsout-default-rtdb';
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const DB = 'http://127.0.0.1:9000';

const ORGANISER = { email: 'organiser@semsout.test', password: 'organiser123', name: 'Door Crew' };
const KEYS = ['DEMOKEY2026A', 'DEMOKEY2026B', 'DEMOKEY2026C', 'DEMOKEY2026D', 'DEMOKEY2026E'];
const COUPLE_KEYS = ['DEMOCOUPLE26A', 'DEMOCOUPLE26B'];
// Demo buzz so the landing page's headcount and "who's going" wall have something to show.
const WALL = ['Priya S.', 'Thabo N.', 'Aarav K.', 'Zanele M.', 'Rohan P.', 'Amaka O.', 'Sneha R.', 'Kwame A.', 'Isha T.', 'Lerato D.', 'Arjun V.', 'Fatima B.', 'Dev M.', 'Naledi K.'];

const signUp = async ({ email, password, name }) => {
  let res = await fetch(`${AUTH}/accounts:signUp?key=demo-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName: name, returnSecureToken: true }),
  });
  if (!res.ok) {
    res = await fetch(`${AUTH}/accounts:signInWithPassword?key=demo-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
  }
  const data = await res.json();
  if (!data.localId) throw new Error(`Could not create ${email}: ${JSON.stringify(data)}`);
  return data.localId;
};

const put = async (path, value) => {
  const res = await fetch(`${DB}/${path}.json?ns=${NS}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
  if (!res.ok) throw new Error(`PUT ${path} failed: ${res.status} ${await res.text()}`);
};

const uid = await signUp(ORGANISER);
await put(`admins/${uid}`, true);
await put(`userProfiles/${uid}`, { displayName: ORGANISER.name, email: ORGANISER.email, createdAt: Date.now() });
await put('event', {
  name: "Sem's Out '26",
  headline: 'The biggest night of the year.',
  tagline: "Semester's out. December's in.",
  date: '2026-12-12',
  startTime: '19:00',
  endTime: '23:30',
  venue: 'Secret venue',
  venueNote: 'Location drops to every pass holder 48 hours before.',
  priceSingle: 300,
  priceCouple: 500,
  currency: 'INR',
  capacity: 400,
  dressCode: 'Dress to be seen. Glitter encouraged.',
  description:
    'Exams are done. Every person you survived this semester with, one room, one night, before December sends us all home. Lights, bass, and nobody talking about marks.',
  lineup: 'Headline DJ set\nLive dhol & percussion\nLaser show\n360° photo booth\nGlitter station\nHot chocolate bar\nConfetti drop at 11 PM',
  organiser: 'The Sem’s Out crew',
  contactEmail: 'crew@semsout.test',
  whatsapp: '+91 90000 00000',
  upiId: 'semsout@okaxis',
  upiName: 'Sems Out Crew',
});
for (const [i, code] of KEYS.entries()) {
  await put(`accessKeys/${code}`, { code, tier: 'single', isActive: true, createdAt: Date.now() + i, createdBy: ORGANISER.email, note: 'Seed batch' });
}
for (const [i, code] of COUPLE_KEYS.entries()) {
  await put(`accessKeys/${code}`, { code, tier: 'couple', isActive: true, createdAt: Date.now() + 10 + i, createdBy: ORGANISER.email, note: 'Seed batch' });
}
await put('stats', { people: 236 });
for (const [i, name] of WALL.entries()) {
  await put(`wall/demo-${i}`, { name, tier: i % 4 === 0 ? 'couple' : 'single', at: Date.now() - i * 600000 });
}

console.log(`Seeded. Organiser: ${ORGANISER.email} / ${ORGANISER.password}`);
console.log(`Solo keys: ${KEYS.join(', ')}`);
console.log(`Couple keys: ${COUPLE_KEYS.join(', ')}`);

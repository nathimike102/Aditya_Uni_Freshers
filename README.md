# Sem's Out '26

*The biggest night of the year.* Saturday 12.12.

The site sells the end-of-semester party and runs the door. Visitors land on a festival-style page with a live countdown, a live headcount, the lineup and two passes: **Solo ₹300** and **Couple ₹500** (admits 2). They pay the crew by UPI or WhatsApp and get a single-use **access key**, then claim a QR pass with it. At the door, the crew scan the pass, and each pass checks in once.

React 18 + Vite + Tailwind, with Firebase Auth and Realtime Database. Hosted on Vercel.

## How it works

| Who | Where | What they do |
| --- | --- | --- |
| Visitor | `/` | Landing page: hero, countdown, "N people are in · X spots left", lineup, who's going, passes, FAQ. Tapping a pass opens a buy sheet with a one-tap UPI payment (exact amount) and a pre-filled WhatsApp message to the crew |
| Guest | `/pass` | Create an account, enter the key (couple keys ask for the plus one's name), get the pass, save it or share it, and invite friends |
| Anyone | `/verify-ticket/:id` | The link inside the QR code. It shows whether the pass is valid, who it admits, or that it's already used |
| Organiser | `/admin` | People coming, arrived, solo/couple split, estimated takings, guest list CSV; door scanner ("Let 2 in" for couples); solo/couple key batches; event editor (prices, capacity, lineup, UPI ID, WhatsApp) |

The pass page updates live: when the door scans it, the guest's phone flips to "Checked in". The headcount and the "who's going" wall (first name + initial, opt-in) update live on the landing page. The headcount stays hidden until 25 people are in.

### Security model

Everything is enforced in [`database.rules.json`](database.rules.json), not in the browser:

- Organisers are accounts listed under `admins/{uid}: true`. Only you can add them, from the Firebase console.
- A guest can create **one** ticket, and only in the same atomic write that redeems an unused, unexpired, active key. The pass tier must match the key (a solo key can't become a couple pass), and admits must match the tier.
- The public headcount can only go up by 1 or 2, and only in the same write that issues a guest's first pass. Wall entries can only be written for your own new pass.
- Only organisers can list tickets, keys or profiles, or check a pass in.
- Anyone can read a **single** pass if they know its ID (the QR link). Nobody can list them.
- Check-in runs as a transaction, so two doors scanning the same pass can't both let it through.

`npm run test:flows` exercises all of this against the emulators (32 checks, including the attack attempts).

## Run it locally (no Firebase project needed)

Requires Node 18+ and Java 11+ (for the Firebase emulators).

```bash
npm install
npm run emulators          # terminal 1: Auth + Realtime DB emulators with the real rules
npm run seed:local         # terminal 2: organiser account, event, 5 demo keys
npm run dev:local          # app on http://localhost:3000, talking to the emulators
npm run test:flows         # optional: end-to-end rule and flow checks
```

Seeded organiser: `organiser@semsout.test` / `organiser123`. Solo keys `DEMOKEY2026A` to `DEMOKEY2026E`, couple keys `DEMOCOUPLE26A` and `DEMOCOUPLE26B`. The seed also adds demo buzz (a headcount of 236 and 14 wall names) so the landing page looks alive; don't seed production.

## Deploy

### 1. Firebase (one-time)

1. In the Firebase console, open your project. Turn on **Authentication → Email/Password** and create a **Realtime Database**.
2. Publish the rules: `npx firebase-tools@13 login`, then `npx firebase-tools@13 use <project-id>`, then `npm run deploy:rules`.
   (Or paste `database.rules.json` into **Realtime Database → Rules** and publish.)
3. Sign up on the deployed site with the organiser account, then copy its UID from **Authentication → Users**.
   In **Realtime Database → Data**, add `admins/<that-uid>` with the value `true` (boolean). Sign out and back in to reach `/admin`.
4. Under **Authentication → Settings → Authorised domains**, add your Vercel domain.

### 2. Vercel

1. Import the repo in Vercel. The framework (Vite) and SPA rewrites come from [`vercel.json`](vercel.json).
2. Add the environment variables from [`.env.example`](.env.example) (the Firebase web config is under **Project settings → General → Your apps**).
   `VITE_SITE_URL` is optional; it defaults to the Vercel production domain and is used for link previews.
3. Deploy. Then open `/admin/event` and set the real date, venue, prices, capacity, lineup, **UPI ID** and **crew WhatsApp number**. The buy buttons use the last two.

### Before the night

- Create key batches in **Access keys** with a note per seller ("Sold by Riya, batch 2"), and download the CSV.
- Test the door scanner on the phones you'll use. Camera access needs HTTPS, which Vercel provides.
- **Find a guest** on the door screen covers dead phones: search by name or pass code.

## Project layout

```
src/
  brand.js              name, tagline, default event copy
  firebase.js           Firebase init (env-driven, emulator support)
  lib/db.js             all database reads and writes
  lib/auth.jsx          session + live event context
  components/Ticket.jsx the pass (also used for image/PDF export)
  pages/                guest pages
  pages/admin/          organiser tools
database.rules.json     security rules
scripts/                emulator seed + flow tests
```

## Design

The concept is a festival headliner poster. A deep violet night carries red and gold stage lasers, an ultra-wide heavy headline fills the screen, the date sits huge as **12.12**, and full-bleed cream and red sections alternate like a printed bill.

| Token | Hex | Use |
| --- | --- | --- |
| Night | `#160A26` | Background |
| Signal | `#FF4530` | Lasers, primary buttons, "OUT." |
| Gold | `#FFC83D` | Date, couple pass, stickers |
| Cream | `#FFF3E3` | Type on night, cards, lineup section |
| Ink | `#1A0F2B` | Type on cream |
| Mist | `#B9A9D9` | Secondary text on night |

Type: Archivo at 125% width / weight 900 for headlines (screen only), Archivo Narrow for supporting display and the pass. The pass sticks to fixed-width fonts and linear gradients so the image and PDF export match the screen.

Design files: `design/link-preview.png` (also served as `og-image.jpg`). The Figma screens and Canva poster live in the organiser's accounts.

# Regulars

A ConceptLab demo: turn first-time diners into regulars with one QR code on the table.

Guests scan, join, and get a welcome reward on their phone. After that the app follows up by itself:
- feedback request after the meal (4–5 stars go to Google, 1–3 go privately to the manager)
- a "we still owe you" reminder on day 7
- a birthday treat a week before the birthday, and a greeting on the day
- bring-a-friend: the friend gets a discount on their first visit; the guest who invited them is rewarded only when that friend actually comes in
- slow-day campaigns, sent only to guests who agreed to offers

Messages appear in the guest's phone view (`/me/<token>`); nothing is really sent by SMS or email.

## Run it

```bash
npm install
npm run build && npm start          # http://localhost:3000
```

Each demo is a SQLite file in `.data/demos/`, created with 36 sample customers on first visit.
Use **Settings → Reset demo** to start again.

## Password and separate demos

Set `DEMO_PASSWORD` to require a password for the dashboard (guest pages stay open). Each browser that opens the
dashboard gets its own demo, with its own sample customers, clock and settings; the QR code and guest links carry
that demo's id, so a client's phone joins the right one. Demos unused for 3 days are deleted.

## Install as an app

Guests can add their rewards page to the home screen: it installs under the restaurant's name and icon and opens
straight to their codes and messages. Android shows an Install button; iPhone shows the Share → Add to Home Screen steps.
Staff can install the dashboard from the sidebar.

Guests can also turn on push notifications: every message the restaurant sends (welcome, feedback request, reminder,
birthday, friend joined, campaign) then appears on their phone, including ones triggered by the demo clock. On iPhone
this works only after adding the app to the home screen (iOS 16.4+). Keys are generated into `.data/vapid.json`;
set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` to keep subscriptions across redeploys.

## Replies and referrals

Guests can reply to any message (with quick replies for booking a table and the menu). Replies land in the dashboard
**Inbox**, staff answer there, and the guest gets the answer as a message and a notification. Replying STOP turns offers
off; START turns them back on.

Every guest has an invite card: share by WhatsApp, the phone's share sheet or a copied link, or show a QR code a friend
scans at the table. The friend gets the bring-a-friend discount for their first visit. The guest who invited them gets the
same reward only when staff redeem the friend's first code, so the restaurant pays only for real visits.

## Showing it

1. Open `/dashboard` on your laptop. For a phone to scan the QR code, open the dashboard through an address
   the phone can reach (your laptop's Wi-Fi IP, or a tunnel such as ngrok); the QR code uses that address.
   Or set `PUBLIC_URL`.
2. The guest joins and gets the welcome code at once; the dashboard's live activity updates.
3. Use the **demo clock** to jump ahead: +2 hours (feedback), +7 days (reminder), the birthday button.
4. **Redeem a code** records the visit. Redeeming an invited friend's first code rewards the guest who invited them.
5. **Campaigns**: send the slow-day offer, then move the clock forward and watch visits come in.
6. **Settings** renames the restaurant and its offers for each pitch.

## Test

```bash
BASE_URL=http://localhost:3000 DEMO_PASSWORD=... npm run test:demo   # the whole story, 43 checks
```

# Regulars

A ConceptLab demo: turn first-time diners into regulars with one QR code on the table.

Guests scan, join, and get a welcome reward on their phone. After that the app follows up by itself:
- feedback request after the meal (4–5 stars go to Google, 1–3 go privately to the manager)
- a "we still owe you" reminder on day 7
- a birthday treat a week before the birthday, and a greeting on the day
- bring-a-friend once a guest reaches 10 points
- slow-day campaigns, sent only to guests who agreed to offers

Messages appear in the guest's phone view (`/me/<token>`); nothing is really sent by SMS or email.

## Run it

```bash
npm install
npm run build && npm start          # http://localhost:3000
```

The SQLite database lives in `.data/regulars.db` and is created with 36 sample customers on first visit.
Delete the file (or use **Settings → Reset demo**) to start again.

## Showing it

1. Open `/dashboard` on your laptop. For a phone to scan the QR code, open the dashboard through an address
   the phone can reach (your laptop's Wi-Fi IP, or a tunnel such as ngrok); the QR code uses that address.
   Or set `PUBLIC_URL`.
2. The guest joins and gets the welcome code at once; the dashboard's live activity updates.
3. Use the **demo clock** to jump ahead: +2 hours (feedback), +7 days (reminder), the birthday button.
4. **Redeem a code** records the visit and unlocks bring-a-friend.
5. **Campaigns**: send the slow-day offer, then move the clock forward and watch visits come in.
6. **Settings** renames the restaurant and its offers for each pitch.

## Test

```bash
BASE_URL=http://localhost:3000 npm run test:demo   # the whole story, 18 checks
```

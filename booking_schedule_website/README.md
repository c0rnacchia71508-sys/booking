# Public Booking Schedule Website

A basic appointment booking site with:
- Public booking page
- Weekday appointment slots, 9:00 AM–5:00 PM, in 30-minute increments
- Name/email/optional notes form
- Server-side protection against double-booking (SQLite unique constraint)
- Admin API to list/cancel bookings

## Run locally
Requires Node.js 18+.

```bash
npm install
ADMIN_TOKEN='use-a-long-secret-value' npm start
```
Open http://localhost:3000

## Admin endpoints
Set `ADMIN_TOKEN` to a long secret before running:
- `GET /api/admin/bookings` with header `x-admin-token: YOUR_TOKEN`
- `DELETE /api/admin/bookings/BOOKING_ID` with the same header

This starter exposes admin management as an API, not a graphical dashboard. Do not use the default token in a live deployment.

## Publish it so other people can book
Deploy the project to a Node.js host that supports persistent disk storage (for the SQLite database), such as a suitable Render/Railway/Fly.io setup. Configure:
- Start command: `npm start`
- Environment variable `ADMIN_TOKEN`: a strong private secret
- Persistent storage mounted for `bookings.sqlite` (set `DB_FILE` to that mounted path)
- HTTPS and any host-provided protection/rate limiting

The public URL from your hosting provider is the shareable booking link. Booking records are stored on the server, so visitors see booked slots across devices.

## Customize
Edit `public/index.html` to change title, styling, weekday schedule, and slot duration. The default is a generic appointment schedule; set your business/service name and policies before publishing.

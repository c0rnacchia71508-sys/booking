# Cornacchia Tech Support Booking — update

This replacement project includes:
- Public schedule with available 30-minute slots (9 AM to 5 PM)
- SQLite unique constraint to prevent double booking
- Optional Google Apps Script webhook for $0 Gmail + Google Calendar automation
- Customer confirmation emails and owner alerts, calendar events and 1-hour popup reminder
- Booking cancellation endpoint webhook support

## GitHub / Render
Upload the files and folders in this ZIP to the repository's existing `booking_schedule_website` folder, replacing the old files. Render settings:
- Root Directory: `booking_schedule_website`
- Build command: `npm install`
- Start command: `npm start`
- Environment variable: `NODE_VERSION=22.16.0`

## Enable free email and calendar automation
1. Open https://script.google.com/ while signed into the Google account whose calendar/email should be used.
2. Create a new project. Copy the entire `google-apps-script/Code.gs` contents into the editor.
3. Replace `REPLACE_WITH_A_LONG_RANDOM_SECRET` with a long private token (letters/numbers). Do not share it publicly.
4. Save, then Deploy > New deployment > select type Web app.
5. Execute as: Me. Who has access: Anyone. Deploy and authorize Calendar/Gmail permissions.
6. Copy the Web app URL.
7. In Render > your booking web service > Environment, add:
   - `GAS_WEB_APP_URL` = the web app URL
   - `GAS_SECRET` = same secret token you entered in Apps Script
8. Save changes; Render will redeploy.

## Important
- The Apps Script email/calendar automation executes using the Google account that deploys the script. This does not require Google Calendar/Gmail connector credentials in the Node app.
- Use the same Google account that owns the calendar.
- Calendar timezone is determined by the Apps Script project/account settings. Set project timezone appropriately.
- SQLite on Render Free uses ephemeral filesystem unless a persistent disk/database is configured. Bookings can be lost on service restart/deploy. For durable bookings, connect a persistent database/storage before relying on the service.
- The webhook email/calendar work is asynchronous after booking is saved. If Google Apps Script fails, the booking may still be saved, and the server log may show the webhook failure.
- A minimal cancel API exists; no customer-facing cancellation UI is included in this update.

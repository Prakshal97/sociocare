# SocioCare

*By SocioKraft*

A digital token-queue system for a busy clinic. Patients scan a QR code at
reception, fill in their name/age/phone, and get a sequential token number.
They can then watch "now serving" update live on their own phone instead of
waiting at the window. Staff manage the queue from a password-protected
admin dashboard.

## Features

- A new QR code is generated automatically each day (`/join/[date]/[token]`).
  Yesterday's QR code stops working once the date rolls over.
- Ticket numbers are assigned atomically (via a SQL `UPDATE ... RETURNING`),
  so concurrent sign-ups can never collide on the same number.
- Patients see a live "now serving" number that polls every 5 seconds — no
  app install needed.
- Admin dashboard: today's QR code, live ticket list, and one-click
  Checked-in / Completed / No-show actions.
- History view per past day + CSV export of that day's patient data.
- Single shared admin password, protected by a signed session cookie.
- Patient entry captures location and previous-visit date, and an opt-in for
  WhatsApp updates.
- Prescription writing per visit (diagnosis, medicines, notes), with a
  print-friendly view, plus saved templates for common cases so medicines
  don't need retyping every time.
- Daily billing: record cash/UPI payment per patient; the dashboard shows
  today's cash/UPI/total.
- WhatsApp messages (appointment confirmation, follow-up reminder, post-visit
  Google review request) via the Meta WhatsApp Cloud API — an optional
  add-on, see below.
- Admin write actions (status changes, billing, prescriptions) survive brief
  network drops: if a request fails to reach the server, it's queued in the
  browser and retried automatically once the connection is back, so nothing
  is lost on a flaky connection.

## Tech stack

Next.js 15 (App Router, TypeScript) + Prisma + PostgreSQL. Deploys cleanly
to Vercel; the database is a serverless Postgres instance (e.g. Neon).

## Local setup

1. Install dependencies:
   ```
   npm install
   ```
2. Create a free Postgres database, e.g. at https://neon.tech (takes ~1 minute,
   no credit card). Copy the connection string it gives you.
3. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — the Postgres connection string from step 2.
   - `ADMIN_PASSWORD` — the password staff will use to log into `/admin`.
   - `SESSION_SECRET` — any long random string, e.g.:
     ```
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - `CLINIC_TZ` — IANA timezone used to decide when "today" rolls over
     (defaults to `Asia/Kolkata`).
4. Push the schema to your database:
   ```
   npx prisma db push
   ```
5. Run the dev server:
   ```
   npm run dev
   ```
6. Visit `http://localhost:3000/admin/login`, log in, and you'll see today's
   QR code. Scan it with your phone (same WiFi) to try the patient flow.

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it into Vercel.
3. Add the same environment variables (`DATABASE_URL`, `ADMIN_PASSWORD`,
   `SESSION_SECRET`, `CLINIC_TZ`) in the Vercel project settings.
4. Deploy. Run `npx prisma db push` once (locally, pointed at the production
   `DATABASE_URL`) to create the tables in your production database.
5. Print or display the QR code shown on `/admin` at reception each day.

## WhatsApp add-on setup

Message sending is off by default (sends are logged as "skipped" so nothing
breaks). To enable it:

1. Create a Meta Business account and a WhatsApp Business app at
   https://developers.facebook.com, and add/verify a sending phone number.
2. Copy the phone number ID and a permanent access token into `.env`:
   `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`.
3. Set `GOOGLE_REVIEW_URL` to your clinic's Google review link.
4. Restart the app. Appointment confirmations send on sign-up (if the patient
   opted in), review requests send when a ticket is marked Completed, and
   follow-up reminders send when an admin clicks "Follow-up" on a ticket.

## Notes

- "Now serving" is derived automatically: it's the highest ticket number
  that's been marked Checked-in or Completed. There's no separate "call
  next" button — marking a patient Checked-in is what advances the display.
- Admin routes (`/admin/*`, `/api/admin/*`) are protected by middleware that
  checks a signed session cookie; there's no separate user database since
  the clinic uses one shared staff password.

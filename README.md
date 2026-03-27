# Booking Website Template

A booking/appointment website built with [ViNext](https://vinext.io/) and Cloudflare D1.

## Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Create a D1 database:
   ```bash
   wrangler d1 create vinext-booking-db
   ```
   Copy the `database_id` into `wrangler.jsonc`.

3. Run migrations:
   ```bash
   pnpm db:migrate        # local
   pnpm db:migrate:remote # production
   ```

4. Configure your business in `wrangler.jsonc` vars section.

5. Start dev server:
   ```bash
   pnpm dev
   ```

6. Deploy:
   ```bash
   pnpm deploy
   ```

## Features

- Responsive booking form with date/time slot selection
- Availability checking with conflict prevention
- Admin dashboard at `/admin` (password-protected)
- Booking approval workflow: pending → confirmed/rejected
- Email notifications (customer confirmation + admin alert)
- i18n-ready (English/French auto-detected)
- Configurable business hours, guest limits, booking types

## Configuration

Edit the `vars` section in `wrangler.jsonc`:

| Variable | Description |
|----------|-------------|
| `BUSINESS_NAME` | Your business name |
| `BUSINESS_EMAIL` | Admin notification email |
| `BUSINESS_PHONE` | Contact phone |
| `BUSINESS_ADDRESS` | Physical address |
| `BUSINESS_TIMEZONE` | Timezone (e.g., `America/New_York`) |
| `ADMIN_PASSWORD` | Admin panel password |
| `SMTP_HOST` | Email service host |
| `FROM_EMAIL` | Sender email address |

Business hours and slot configuration are stored in D1 and editable via the admin panel.

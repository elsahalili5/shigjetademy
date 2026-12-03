# Stripe test mode, locally

Shigjetademy takes student payments through Stripe Checkout. Everything here uses Stripe's test mode: no real money moves, and the app refuses any key that is not `sk_test_...`.

## How a payment flows

1. A student or parent clicks **Pay now**. The backend creates a `Payment` (status `PENDING`) and an embedded Stripe Checkout Session for the invoice's own amount, and returns its client secret.
2. The payment form opens in a dialog on our own Payments page (Stripe's form in an iframe, so card details never reach our server). When the card is paid the dialog closes and the page shows "Confirming payment…", then refreshes on its own until the invoice is Paid.
3. Stripe calls `POST /api/webhooks/stripe`. The backend checks the signature on the raw body, then marks the payment `SUCCEEDED` and the invoice `PAID`, and writes one ledger entry: gross, the 3% platform fee, and the net owed to the institution.
4. Failed or expired checkouts mark the payment `FAILED`. No fee is taken.

An invoice is never marked paid from the browser. Only the signed webhook does that.

## Setup

1. Create a free Stripe account and stay in **Test mode** (sandbox). Nothing in test mode costs money.
2. Developers, API keys: copy the **Secret key** (`sk_test_...`) into `backend/.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   ```
   Also copy the **Publishable key** (`pk_test_...`) into `frontend/.env` (see `frontend/.env.example`) and restart the frontend dev server, which only reads `.env` at startup:
   ```
   VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```
   It is safe to expose in the browser and is what shows the payment form inside the page.
3. Install the Stripe CLI, which forwards Stripe's webhooks to your machine.
   - macOS with a current Xcode / Command Line Tools: `brew install stripe/stripe-cli/stripe`
   - Otherwise download the binary for your system from https://github.com/stripe/stripe-cli/releases and put `stripe` on your PATH.
4. Get the webhook signing secret and keep the forwarder running:
   ```
   cd backend && npm run stripe:listen
   ```
   (it reads `STRIPE_SECRET_KEY` from `backend/.env`, so no `stripe login` is needed, and it forwards only the events the app handles: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `refund.created`, `refund.updated`). It prints `whsec_...`. Put it in `backend/.env`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```
5. Restart the backend. With both keys set, Stripe is used. Leave `PAYMENTS_SIMULATED=false`.

## Try it

1. Courses, Edit a course, Payment settings: set a price and save. Students already enrolled are invoiced straight away; new enrolments are invoiced when they are enrolled.
2. Sign in as the student, or their parent, open Payments and click **Pay now**. Apply the database migrations first (`npm run db:deploy` in `backend/`).
3. In the payment form use the test card `4242 4242 4242 4242`, any future expiry, any CVC, any postal code. Other test cards: https://docs.stripe.com/testing
4. Back on Payments the invoice turns Paid within seconds. The school's Payments page shows the transaction with the 3% fee, and the platform admin sees the commission per institution.
5. As staff, refund a paid invoice from Payments, Invoices, Paid. A refund made in the Stripe dashboard is picked up too (`refund.created` / `refund.updated`).

## Without a Stripe account

Set `PAYMENTS_SIMULATED=true` in `backend/.env` (development only; ignored in production and when both Stripe keys are set). Pay now then opens a local test page that sends the same kind of signed event through the same webhook, ledger and fee code. It does not exercise Stripe itself.

## Troubleshooting

- **"Online payments aren't set up yet"**: one of `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` is empty, and the simulated mode is off. Restart the backend after editing `.env`.
- **Paid on Stripe but the invoice stays open**: `stripe listen` is not running, or its `whsec_...` differs from `.env`. Restart the listener and copy the secret it prints.
- **400 Invalid signature**: the webhook secret in `.env` is not the one the running listener uses.
- **Only `sk_test_` keys work.** A live key is refused on startup of the first payment call.

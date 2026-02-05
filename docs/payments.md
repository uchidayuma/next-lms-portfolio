# Payments Integration (Stub)

On successful purchase, call the webhook to grant enrollment:

- Endpoint: `POST /api/webhooks/payment`
- Headers: `x-webhook-secret: $PAYMENT_WEBHOOK_SECRET`
- Body: `{ "courseId": "...", "userEmail": "..." }` (or `userId`)

This creates or updates an entry in `public.enrollments` with `status = 'active'`.

## Env
- `PAYMENT_WEBHOOK_SECRET` – shared secret used to authenticate the webhook.

## Next Steps
- Integrate your payment provider (CCBill/etc.) to call the webhook on `checkout.session.completed`-like events.
- Add a `purchases` table to record transactions (amount, currency, provider id).

## Checkout stub

- `POST /api/checkout` with `{ courseId, provider: 'mock'|'ccbill' }` returns `{ url }` to redirect.
- For `mock`, it returns `/thank-you`. In real integration, redirect to the provider.


## CCBill Checkout
- Use `POST /api/checkout` with `{ courseId, provider: 'ccbill' }` to receive a FlexForms URL.
- Configure env:
  - `CCBILL_MERCHANT_ID`, `CCBILL_SUBACC`, `CCBILL_FORM_NAME`
  - `CCBILL_FLEXFORMS_BASE` (optional, defaults to CCBill API base)
  - `CCBILL_SALT` (optional if dynamic pricing with checksum is enabled)
- The checkout builder attaches custom parameters (course/user) and return/cancel URLs.
- For dynamic pricing, adjust mapping in `src/lib/ccbill.ts` as per your account.

## Webhook
- Continue using `POST /api/webhooks/payment` with header `x-webhook-secret: $PAYMENT_WEBHOOK_SECRET`.
- Map CCBill success events to a call to this webhook with `courseId` and `userEmail` (or `userId`).

# Environment Variables Reference

This project uses Supabase for auth/DB, Bunny Stream for video delivery, and CCBill for payments.

## Bunny Stream (Video Upload + Playback)
- `BUNNY_STREAM_LIBRARY_ID`: Your Bunny Stream library ID.
- `BUNNY_STREAM_API_KEY`: API key with permissions to create/upload videos.
- `BUNNY_PLAYBACK_BASE`: Playback base domain (e.g., `https://vz-<zone>.b-cdn.net`).
- `BUNNY_SECURITY_KEY`: URL Token Authentication security key configured on the playback domain.
- `BUNNY_SIGN_TTL_SECONDS`: Token lifetime for signed HLS (default 600 seconds).
- `BUNNY_SIGN_BIND_IP`: `true` to bind the token to the client IP.

Upload behavior:
- `UPLOAD_PROVIDER`: `bunny` (production) or `mock` (development).
- `MOCK_HLS_URL`: Test HLS URL returned when using `mock`.

## CCBill (Payments)
- `CCBILL_MERCHANT_ID` (`clientAccnum`): Your CCBill account number.
- `CCBILL_SUBACC` (`clientSubacc`): Sub-account code (e.g., `0000`).
- `CCBILL_FORM_NAME` (`formName`): FlexForms form name/ID.
- `CCBILL_FLEXFORMS_BASE`: FlexForms base URL (default `https://api.ccbill.com/wap-frontflex/flexforms`).
- `CCBILL_CURRENCY`: ISO currency (e.g., `USD`). Used for dynamic pricing if you pass price.
- `CCBILL_SALT`: Optional checksum salt if your FlexForms setup requires dynamic pricing checksums.

Payments controller:
- `PAYMENT_PROVIDER`: Default provider for checkout (`ccbill` or `mock`).
- `PAYMENT_WEBHOOK_SECRET`: Shared secret for calling `POST /api/webhooks/payment` to grant enrollments.

## Supabase (Auth/DB)
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase API URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Publishable key for client usage.
- `SUPABASE_URL`: Server-side API URL (same as above for local).
- `SUPABASE_SERVICE_ROLE_KEY`: Secret key for server (never expose to client).
- `NEXT_PUBLIC_SUPABASE_VIDEO_BUCKET`: Bucket used for staging lesson video uploads from the browser (default `lesson-uploads`).
- `SUPABASE_VIDEO_UPLOAD_BUCKET`: Server-side override for the staging bucket (defaults to the value above).

## Site
- `NEXT_PUBLIC_SITE_URL`: Base URL of the Next.js app, used for redirects and SSR fetch.

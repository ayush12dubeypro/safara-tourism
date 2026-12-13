# SAFARA Safety Center

Functional web/PWA implementation of the four SAFARA Safety Center screens.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The API runs on port `5174`.

## Truthful provider behavior

- GPS and weather use browser geolocation and Open-Meteo. Location permission is requested only after user action.
- Contacts, tracking, incident drafts, evidence and the priority outbox persist locally in IndexedDB. Offline SOS payloads are AES-GCM encrypted with a non-extractable device key before storage.
- Development uses an atomic local JSON store. Production requires `DATABASE_URL` and persists through PostgreSQL. Production authentication accepts SAFARA JWTs from an Authorization header or an HttpOnly `safara_access` cookie and verifies them against JWKS.
- SMS delivery is never simulated. With no `SMS_PROVIDER`, dispatch returns `SMS_PROVIDER_NOT_CONFIGURED`. Twilio and MSG91 adapters record only `provider_accepted` until a signed delivery webhook confirms delivery.
- Evidence uses short-lived authorized targets, signature/size validation, and an explicit completion check. Development uses private local files; production requires signed S3-compatible object storage.
- Offline map download supports provider-approved raster tiles, storage quota/persistence checks, progress, cancellation, completion verification, listing and deletion. It remains disabled until `MAP_OFFLINE_TILE_URL_TEMPLATE` is configured with a provider that permits offline use.
- Scheduled check-ins, missed-check escalation, temporary SOS delivery retry, share expiry and retention cleanup run in the server worker loop. Web Push reminders activate when VAPID configuration is present.
- Voice SOS uses the selected English, Hindi, or Marathi recognition locale. After the user enables the microphone, saying “Help Safara” (or the displayed localized phrase) invokes the same idempotent SOS dispatch pipeline as the hold button. Browsers cannot listen while the page is closed or before microphone permission is granted.

## Private setup

Copy `.env.example` to `.env.local` and place secrets there. Never commit `.env.local`. For production, put values in the deployment platform's secret manager.

Required for real Twilio SMS: set `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY`, `TWILIO_API_SECRET`, `TWILIO_MESSAGING_SERVICE_SID`, and a public HTTPS `SOS_STATUS_CALLBACK_URL` ending at `/api/webhooks/sms/twilio`. Set `TWILIO_AUTH_TOKEN` so callback signatures can be verified. In local development only, `TWILIO_AUTH_TOKEN` plus `TWILIO_FROM_NUMBER` can replace the API key and Messaging Service pair.

Required production configuration:

- Configure SAFARA's `AUTH_JWKS_URL`, `AUTH_ISSUER`, and `AUTH_AUDIENCE`; the client reuses the existing `sft_access` token when present.
- Set `DATABASE_URL` to PostgreSQL.
- Set `STORAGE_PROVIDER=s3`, the bucket/region, and credentials through the deployment secret manager (or its workload identity).
- Configure an offline tile template only after confirming provider terms permit bulk/offline use.
- Set VAPID keys and `PUSH_CONTACT_EMAIL` for device reminders. The API process runs the worker loop; deploy one worker-enabled API instance per database state deployment.

## Browser limitations

Browsers cannot silently send carrier SMS, guarantee background GPS after suspension, or universally control a camera torch. SAFARA uses server-side SMS, an explicit `sms:` fallback, visible foreground tracking, IndexedDB synchronization, and screen-flash fallback.

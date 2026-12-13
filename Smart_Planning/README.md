# SAFARA

SAFARA is an independent unified Indian travel interface for trains, flights, buses, and hotels. It is not IRCTC, Indian Railways, an airline, a bus operator, or a hotel chain.

## Run Locally

```bash
npm install
npm run dev
```

Useful commands:

```bash
npm run dev:web
npm run dev:server
npm run lint
npm test
npm run build
```

## Booking Modes

- `demo`: uses clearly labelled sample results for development and automated tests.
- `handoff`: preserves SAFARA search/review UX and continues booking on allowlisted external providers.
- `authorized_api`: reserved for contracted provider integrations. Secrets stay server-side.

Copy `.env.example` to `.env` for local configuration. Do not commit real secrets.

## Current Provider Status

The app currently ships with a normalized demo provider and safe official-provider handoff. Live pricing, PNR, running status, ticketing, payment, cancellation, and provider confirmations require authorized commercial/API credentials.

To show current trains, flights, buses, or hotels inside SAFARA, configure `BOOKING_MODE=authorized_api` plus the provider search/revalidate/checkout URLs and credentials from `.env.example`. Without those credentials, SAFARA deliberately refuses to fake live inventory.

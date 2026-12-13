# Provider Integrations

| Service | Provider | API Available | Credentials Required | Current Mode |
| --- | --- | --- | --- | --- |
| Train | IRCTC/authorized PSP | Authorized/contracted integration only; public booking docs describe portal workflow | Yes | demo/handoff |
| Flight | IRCTC Air/provider | Portal booking verified at `https://www.air.irctc.co.in/`; commercial API must be verified before use | Verify | demo/handoff |
| Bus | IRCTC Bus/provider | Portal booking verified at `https://www.bus.irctc.co.in/`; commercial API must be verified before use | Verify | demo/handoff |
| Hotel | IRCTC Hotels/provider | Portal booking verified at `https://hotels.irctc.co.in/`; commercial API must be verified before use | Verify | demo/handoff |
| Payment | Hosted payment gateway | Not configured | Yes | unavailable |

Official handoff URLs are centralized in `src/config/providers.js` and `server/config/providers.js`.

No scraping, captcha bypass, private endpoint use, iframe bypassing, or fake booking confirmation is implemented.

## Authorized API Contract

Set `BOOKING_MODE=authorized_api` only after a contracted provider gives SAFARA permission and credentials.

Search endpoints are configured as exact URLs:

```env
RAIL_PROVIDER_ENABLED=true
RAIL_SEARCH_URL=https://provider.example/rail/search
RAIL_REVALIDATE_URL=https://provider.example/rail/revalidate
RAIL_CHECKOUT_URL=https://provider.example/rail/checkout
RAIL_API_KEY=...
```

Equivalent variables exist for `FLIGHT_*`, `BUS_*`, and `HOTEL_*`.

Search responses must be normalized before they reach React:

```json
{
  "source": "authorized_provider",
  "results": [
    {
      "id": "train-12952-2026-08-24",
      "type": "train",
      "trainNumber": "12952",
      "trainName": "Mumbai Rajdhani Express",
      "origin": { "code": "MMCT", "name": "Mumbai Central" },
      "destination": { "code": "NDLS", "name": "New Delhi" },
      "departure": { "date": "2026-08-24", "time": "17:00" },
      "arrival": { "date": "2026-08-25", "time": "08:32" },
      "durationMinutes": 932,
      "classes": [
        {
          "code": "3A",
          "name": "AC 3 Tier",
          "fare": { "amount": 2320, "currency": "INR" },
          "availability": { "status": "AVAILABLE", "count": 24 }
        }
      ]
    }
  ]
}
```

Checkout responses must return a hosted payment URL:

```json
{
  "checkoutUrl": "https://provider.example/checkout/session/abc",
  "providerReference": "provider-booking-or-session-id"
}
```

If a supplier returns a different response shape, add a provider-specific normalizer inside `server/services/travel/providers/authorized/` rather than changing React cards.

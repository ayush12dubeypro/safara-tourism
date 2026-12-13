# Booking Flow

Current flow:

1. Search on SAFARA.
2. Review normalized demo/handoff results.
3. Select an option.
4. SAFARA shows a provider handoff dialog.
5. The allowlisted provider opens with `noopener,noreferrer`.

Live authorized flow:

1. SAFARA sends search criteria to `/api/{service}/search`.
2. The backend calls the contracted provider using server-only credentials.
3. SAFARA renders normalized live results inside our UI.
4. User selects a result/class/room.
5. SAFARA calls `/api/bookings/checkout`.
6. The provider returns a hosted checkout/payment URL.
7. Only payment/final provider checkout opens outside SAFARA.

Authorized API future flow:

1. Search.
2. Results.
3. Selection.
4. Traveller details.
5. Server-side revalidation.
6. Provider booking initialization.
7. Hosted payment session.
8. Verified webhook.
9. Confirmation.

SAFARA never treats a browser query string such as `payment=success` as proof of payment.

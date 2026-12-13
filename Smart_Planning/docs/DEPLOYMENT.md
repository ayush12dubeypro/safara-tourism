# Deployment

Build frontend:

```bash
npm run build
```

Run API:

```bash
npm run dev:server
```

Environment:

```env
PORT=3001
CLIENT_ORIGIN=https://your-safara-domain.example
BOOKING_MODE=handoff
```

Use `authorized_api` only after provider contracts, backend credentials, and payment gateway verification are complete.

# Run SAFARA On Another Device

## Requirements

- Node.js 20 or newer
- npm

## Steps

```bash
npm install
npm run dev
```

Then open the local URL shown by Vite, usually:

```text
http://localhost:5173/
```

If port `5173` is busy, Vite will show another port.

## Production Build

```bash
npm install
npm run build
npm run dev:server
npm run preview
```

The app currently runs in demo mode unless real authorized provider credentials are configured in `.env`.

Copy `.env.example` to `.env` only if you need to change booking/provider mode.

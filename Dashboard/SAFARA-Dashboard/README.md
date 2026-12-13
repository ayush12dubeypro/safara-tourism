# SAFARA Dashboard

Complete SAFARA dashboard project for local development in VS Code.

## Requirements

- Node.js 22.13 or newer
- npm
- VS Code

## Open and run in VS Code

1. Extract the ZIP file.
2. Open the extracted `SAFARA-Dashboard` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open the local URL printed in the terminal, normally:

   ```text
   http://localhost:5173
   ```

## Main routes

- `/` — SAFARA dashboard
- `/dashboard` — SAFARA dashboard
- `/profile` — Profile and settings

## Useful commands

```bash
npm run dev
npm run lint
npm run build
```

## Main SAFARA files

```text
app/dashboard/page.tsx
app/profile/page.tsx
app/globals.css
components/safara-dashboard.tsx
```

The `node_modules`, generated build output, and local caches are intentionally
excluded. Running `npm install` recreates everything required locally.

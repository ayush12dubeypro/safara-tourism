# SAFARA Platform

SAFARA is organized as a single multi-application workspace. Each domain keeps
its own framework and dependencies, while the repository root provides shared
commands and cross-application navigation.

## Applications

| Application | Directory | Local URL |
| --- | --- | --- |
| Landing Page | `SAFARA-Landing-page` | `http://localhost:5173` |
| Dashboard | `Dashboard/SAFARA-Dashboard` | `http://localhost:5178/dashboard` |
| Authentication API | `scripts/auth-server.mjs` | `http://localhost:5179/api/auth/health` |
| Smart Planning | `Smart_Planning` | `http://localhost:5174` |
| Smart Planning API | `Smart_Planning/server` | `http://localhost:3001/api/health` |
| Safety Center | `Safety_Center` | `http://localhost:5175` |
| Safety Center API | `Safety_Center/server` | `http://localhost:5176/api/health` |
| Travel Community | `Travel Community` | `http://localhost:5177/community` |

## Run the integrated platform

Install each application once using its existing lockfile, then run from the
repository root:

```powershell
npm run dev
```

The root process starts the landing page, dashboard, Smart Planning web
application and API, Safety Center web application and API, and Travel
Community together. Open `http://localhost:5173` to enter the platform through
the landing page. Press
`Ctrl+C` once to stop the platform.

## Cross-application configuration

The landing page reads `VITE_DASHBOARD_URL`, `VITE_SMART_PLANNING_URL`,
`VITE_SAFETY_CENTER_URL`, and `VITE_TRAVEL_COMMUNITY_URL`. The integrated local
launcher supplies the local service URLs automatically. Login and registration
stay on the landing page. Registration records are stored in `data/users.json`
with hashed passwords. After a verified login, the session cookie unlocks the
dashboard. Landing-page feature cards remain informational and do not navigate.

The dashboard reads `NEXT_PUBLIC_SMART_PLANNING_URL`. The integrated local
launcher supplies `http://localhost:5174` automatically. The two controls
labelled Smart Planning open that home page, while trip-planning CTAs append
`/travel-planning`. Set the variable in deployment environments to the
deployed Smart Planning base URL.

The dashboard reads `NEXT_PUBLIC_SAFETY_CENTER_URL` for the Safety Center
home page. The integrated launcher supplies `http://localhost:5175` locally.

The dashboard reads `NEXT_PUBLIC_TRAVEL_COMMUNITY_URL` for the Travel
Community application. The integrated launcher supplies
`http://localhost:5177` locally, and both Dashboard controls open its
`/community` landing page.

## Architecture rule

Keep domain-specific UI inside its application directory. Put only shared
contracts, configuration, tooling, and reusable packages at the repository
root. This keeps domain interfaces decoupled from the dashboard implementation
as the platform grows.

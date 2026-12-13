# Architecture

SAFARA is structured as a Vite React frontend plus a small Node API server.

Frontend calls only SAFARA-owned `/api` endpoints through `src/api/client.js`. UI components consume normalized travel models and do not depend on provider-specific response shapes.

Backend routes live in `server/routes/api.js`. Provider-specific behavior sits under `server/services/travel/providers`. The current provider is `DemoTravelProvider`; authorized providers can replace it behind the same contract.

Search state is encoded in route query strings so result pages can be refreshed, shared, and navigated with browser back/forward.

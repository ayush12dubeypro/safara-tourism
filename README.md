# SAFARA — Smart Tourism, Safety & Community Platform

SAFARA is an integrated multi-application tourism platform designed around the complete traveler lifecycle: **destination discovery**, **authenticated trip dashboarding**, **smart travel planning**, **real-time traveler safety & SOS**, and **community travel sharing**.

Each domain keeps its own framework, runtime, and dependencies inside its application directory, while the repository root provides unified orchestration (`scripts/dev.mjs`), shared authentication (`scripts/auth-server.mjs`), and cross-application navigation.

> **Explore the thinking & system design:**
> - [Plan of Thought & Product Roadmap](docs/PLAN_OF_THOUGHT.md) — Problem framing, live feature & trip-planning inventory, architectural trade-offs, and roadmap.
> - [System Architecture & APIs](docs/ARCHITECTURE.md) — Service topology, authentication sequence, UI modules, and backend API breakdown.
> - [Free Hosting & Google Play Console Guide](docs/DEPLOYMENT_PLAY_CONSOLE.md) — Free-tier deployment and Android `.aab` packaging.

---

## System Architecture

```mermaid
flowchart TB
    User(["Traveler / Browser"]) --> Landing["Landing Page (Vite + React :5173)"]
    Landing -->|"Register / Sign In (HttpOnly Cookie)"| Auth["Auth API (Node HTTP :5179)"]
    Landing -->|"Authenticated Session"| Dash["Dashboard (Vite + React :5178/dashboard)"]

    Dash --> SmartWeb["Smart Planning Web (Vite + React :5174)"]
    SmartWeb --> SmartAPI["Smart Planning API (Node HTTP :3001)"]

    Dash --> SafetyWeb["Safety Center Web (Vite + React :5175)"]
    SafetyWeb <-->|"REST + Socket.IO"| SafetyAPI["Safety Center API (Express + Socket.IO :5176)"]

    Dash --> Community["Travel Community (Next.js :5177/community)"]

    SmartWeb -->|"/api/agent (ReAct)"| AIAgent["FastAPI ReAct AI Agent (Python :5180)"]
    SafetyWeb -->|"/api/agent + Voice SOS Fast-Path"| AIAgent
    AIAgent --> SmartAPI
    AIAgent --> SafetyAPI
```

---

## Applications & Feature Plans

| Application / Service | Directory | Key Modules & Live Plans | Local URL |
| --- | --- | --- | --- |
| **Landing Page** | `SAFARA-Landing-page` | 29 India destinations across 5 regions, 6 Smart Features, 3-step guide, inline Sign In / Register modals | `http://localhost:5173` |
| **Dashboard** | `Dashboard/SAFARA-Dashboard` | Auth-gated traveler hub (`/dashboard`, `/leaderboard`, `/profile`) linking all SAFARA modules | `http://localhost:5178/dashboard` |
| **Authentication API** | `scripts/auth-server.mjs` | `scrypt` password hashing, `data/users.json` + SQLite (`safara-auth.db`) persistent 7-day `HttpOnly` cookie sessions (`safara_session`) | `http://localhost:5179/api/auth/health` |
| **Smart Planning Web** | `Smart_Planning` | 4-mode search (Trains, Flights, Bus, Hotels), PNR/Train Status/Seat tools, `/travel-planning` itinerary, budget & safety-mode builder, PWA manifest | `http://localhost:5174` |
| **Smart Planning API** | `Smart_Planning/server` | Search, locations, SQLite saved trips & UPI/Razorpay test checkout, live weather (`Open-Meteo`) & nearby stations/landmarks (`Wikipedia` + `OSM`), PNR validation | `http://localhost:3001/api/health` |
| **Safety Center Web** | `Safety_Center` | 4 tabs: 3s Hold & Voice SOS (`en`/`hi`/`mr`), Live Leaflet Monitoring, Incident Reporting with offline queue, Verified Contacts & India helplines | `http://localhost:5175` |
| **Safety Center API** | `Safety_Center/server` | Contacts & verification, SOS dispatch/retries, GPS sessions, revocable share links, check-in escalation, evidence uploads | `http://localhost:5176/api/health` |
| **Travel Community** | `Travel Community` | `/community` (Forum, Reviews, Traveler Connect) and `/shorts` (`For You`, `Following`, `Nearby` video feeds) | `http://localhost:5177/community` |
| **ReAct AI Agent** | `AI_Agent` | Lightweight Python **FastAPI + LangGraph** ReAct (`Thought → Action → Observation`) assistant with live weather/nearby/wiki tools, trip-plan access & voice `"Help Help"` SOS | `http://localhost:5180/api/agent/health` |

---

## Contributors

- **Daivik Jaiswal** — Team Lead
- **Pradeep Jaiswal** — UI/UX Designer
- **Ayush Dubey** — Data Analyst

---

## Development Roadmap Overview

```mermaid
flowchart TB
    P1["Phase 1: Foundation\nMulti-app workspace, shared Auth API, root dev launcher"] --> P2["Phase 2: Core Modules\nSmart Planning, Safety Center SOS & tracking, Community & Shorts"]
    P2 --> P3["Phase 3: Production Hardening\nManaged DB persistence, live SMS/Push/Booking keys, full media hosting"]
```

---

## Run the Integrated Platform

Install each application's dependencies once using its lockfile (and build the Safety Center server bundle if `Safety_Center/dist-server/index.js` is not yet generated), then start the full platform from the repository root:

```powershell
npm run dev
```

The root launcher ([scripts/dev.mjs](scripts/dev.mjs)) starts the Auth API, Landing Page, Dashboard, Smart Planning web + API, Safety Center web + API, and Travel Community together. Open `http://localhost:5173` to enter the platform through the landing page. Press `Ctrl+C` once to stop all services.

---

## Cross-Application Configuration

- **Landing Page (`SAFARA-Landing-page`)** reads `VITE_AUTH_API_URL`, `VITE_DASHBOARD_URL`, `VITE_SMART_PLANNING_URL`, `VITE_SAFETY_CENTER_URL`, and `VITE_TRAVEL_COMMUNITY_URL`. Registration records are stored in `data/users.json` with salted `scrypt` password hashes, and verified logins issue an `HttpOnly` session cookie (`safara_session`) that unlocks the dashboard.
- **Dashboard (`Dashboard/SAFARA-Dashboard`)** reads `NEXT_PUBLIC_AUTH_API_URL`, `NEXT_PUBLIC_SMART_PLANNING_URL`, `NEXT_PUBLIC_SAFETY_CENTER_URL`, and `NEXT_PUBLIC_TRAVEL_COMMUNITY_URL` (the Smart Planning trip CTAs append `/travel-planning`, and Travel Community controls open `/community`).
- **Root launcher (`scripts/dev.mjs`)** injects all local service URLs automatically during development.

## Architecture Rule

Keep domain-specific UI inside its application directory. Put only shared contracts, configuration, tooling, and reusable packages at the repository root. This keeps domain interfaces decoupled from the dashboard implementation as the platform grows.

# SAFARA — System Architecture

This document details the technical architecture, service boundaries, authentication flow, UI views, and API surfaces of the SAFARA platform.

---

## 1. High-Level Topology

```mermaid
flowchart TB
    Browser(["User Browser"])

    subgraph FE["Frontend Applications"]
        Landing["SAFARA-Landing-page\nVite 5 + React 18 + GSAP\n:5173"]
        Dashboard["Dashboard/SAFARA-Dashboard\nVite 8 + React 19 + Recharts + Radix\n:5178"]
        SmartWeb["Smart_Planning\nVite 8 + React 19 + Tailwind v4\n:5174"]
        SafetyWeb["Safety_Center\nVite 6 + React 19 + Leaflet\n:5175"]
        Community["Travel Community\nNext.js 16 + React 19 + IDB\n:5177"]
    end

    subgraph BE["Backend APIs & Persistence"]
        AuthAPI["scripts/auth-server.mjs\nNode HTTP\n:5179"]
        AuthStore[("data/users.json")]

        SmartAPI["Smart_Planning/server\nNode HTTP\n:3001"]

        SafetyAPI["Safety_Center/server\nExpress + Socket.IO + Zod\n:5176"]
        SafetyStore[("safety-center.json + uploads/")]

        AIAgent["AI_Agent/main.py\nPython FastAPI + ReAct Loop\n:5180"]
    end

    Browser --> Landing
    Browser --> Dashboard
    Browser --> SmartWeb
    Browser --> SafetyWeb
    Browser --> Community

    Landing -->|"Register / Login / Session"| AuthAPI
    Dashboard -->|"Session Check"| AuthAPI
    AuthAPI --> AuthStore

    SmartWeb -->|"Search / PNR / Handoff"| SmartAPI
    SafetyWeb <-->|"REST + Socket.IO"| SafetyAPI
    SafetyAPI --> SafetyStore

    SmartWeb -->|"/api/agent/chat"| AIAgent
    SafetyWeb -->|"/api/agent/chat + Voice SOS"| AIAgent
    AIAgent --> SmartAPI
    AIAgent --> SafetyAPI
```

---

## 2. Authentication & Session Sequence

```mermaid
sequenceDiagram
    participant U as Traveler Browser
    participant L as Landing Page (:5173)
    participant A as Auth API (:5179)
    participant D as Dashboard (:5178)

    U->>L: Submit registration form
    L->>A: POST /api/auth/register
    A-->>L: 201 Created (salted scrypt hash stored)

    U->>L: Submit sign-in credentials
    L->>A: POST /api/auth/login
    A-->>L: 200 OK + Set-Cookie: safara_session (HttpOnly, SameSite=Lax)

    U->>D: Navigate to /dashboard, /leaderboard, or /profile
    D->>A: GET /api/auth/session (with credentials)
    alt Valid session cookie
        A-->>D: 200 OK { user }
        D-->>U: Render Dashboard & cross-app links
    else Missing or expired session
        A-->>D: 401 Unauthorized
        D-->>U: Redirect to Landing Page (:5173) with Sign In modal
    end
```

---

## 3. Module Breakdown

### A. Root Orchestrator (`scripts/dev.mjs`)
- Spawns all 8 development processes concurrently (`auth-api`, `landing`, `dashboard`, `smart-planning-web`, `smart-planning-api`, `safety-center-web`, `safety-center-api`, `travel-community`).
- Injects cross-application URL environment variables (`NEXT_PUBLIC_*` and `VITE_*`) automatically and handles clean shutdown on `SIGINT` / `SIGTERM`.

### B. Authentication API (`scripts/auth-server.mjs`, Port `5179`)
- **Endpoints:**
  - `GET /api/auth/health` — Health check (`{ ok: true, storage: "sqlite+json" }`)
  - `POST /api/auth/register` — Validates name/email/password and writes `scryptSync` salted password hashes atomically to `data/users.json`
  - `POST /api/auth/login` — Verifies hash with `timingSafeEqual` and issues `safara_session` cookie (7-day TTL, persisted in SQLite `data/safara-auth.db` across server restarts)
  - `GET /api/auth/session` — Validates active session cookie from SQLite
  - `POST /api/auth/logout` — Clears session cookie and deletes SQLite session entry

### C. Landing Page (`SAFARA-Landing-page`, Port `5173`)
- Built with Vite 5, React 18, and GSAP for scroll-driven hero storytelling (`Auto Scroll` / `Scroll Manually`), 5 regional India destination carousels (29 destinations), 6 SAFARA Smart Feature cards, 3 contributor cards, 3-step How SAFARA Works guide, and Sign In / Register modals.
- Includes media validation/manifest sync scripts (`media:validate`, `media:import`, `media:sync`).

### D. Dashboard (`Dashboard/SAFARA-Dashboard`, Port `5178`)
- Built with Vite 8, React 19, Recharts, Radix UI / shadcn components, and Drizzle ORM dependencies.
- Enforces session gating on `/dashboard`, `/leaderboard`, and `/profile`, redirecting unauthenticated visitors back to `http://localhost:5173` to sign in.
- Serves as the central hub linking to Smart Planning (`/travel-planning`), Safety Center, and Travel Community (`/community`).

### E. Smart Planning (`Smart_Planning`, Web `:5174` / API `:3001`)
- **Frontend:** Vite 8, React 19, Tailwind CSS v4, Framer Motion, React Router.
  - **Routes:** `/` (4-mode search: Trains, Flights, Bus, Hotels + quick utilities & offers), `/travel-planning` (Trip Builder with `Itinerary`, `Budget`, `Bookings`, `Activated mode`, and `Notes` tabs + checklists), `/my-trips`, `/pnr-status`, `/train-status`, `/seat-availability`, `/help`.
- **API (`Smart_Planning/server/routes/api.js`):**
  - `GET /api/health` & `GET /api/providers` — Booking mode and provider capabilities
  - `GET /api/:service/search` — Search across `trains`, `flights`, `buses`, and `hotels`
  - `GET /api/locations` — Location lookup
  - `POST /api/bookings/revalidate` & `POST /api/bookings/checkout` — Idempotent booking validation / authorized checkout (`409` unless `authorized_api` is configured)
  - `POST /api/bookings/handoff` — Allowlisted official booking provider redirect
  - `GET /api/pnr/status` — 10-digit PNR status validation and lookup
  - `GET / POST /api/trips` — SQLite-persisted (`smart-planning.db`) saved trips
  - `POST /api/payments/create-order`, `POST /api/payments/verify`, `GET /api/payments/:orderId` — Idempotent zero-cost UPI intent + HMAC-SHA256 verified sandbox/Razorpay-ready checkout
  - `GET /api/live/weather` — Real-time weather via Open-Meteo (zero API key)
  - `GET /api/live/nearby` — Location-aware famous landmarks, nearby railway/metro stations & Haversine distances via OpenStreetMap Nominatim, Overpass & Wikipedia GeoSearch

### F. Safety Center (`Safety_Center`, Web `:5175` / API `:5176`)
- **Frontend:** Vite 6, React 19, Leaflet maps (`Street`, `Satellite`, `Terrain`, `Safety Zones` layers), IndexedDB (`idb`) offline queue, Socket.IO client, across 4 tabs: `Emergency SOS`, `Live Monitoring`, `Report Incident`, and `Emergency Contacts`.
- **Backend (`Safety_Center/server/index.ts`):** Express, Helmet, CORS, Zod validation, `jose` JWKS/JWT verification (in production), Twilio SMS dispatch + signed webhook verification, Web Push (`web-push`), and Socket.IO realtime rooms.
- **Key Capabilities & Endpoints:**
  - Trusted emergency contacts & 48-hour verification invitations (`/api/contacts`, `/api/contacts/:id/verification`, `/api/public/contact-verification/:token`)
  - Idempotent SOS dispatch, retry backoff & resolution (`/api/sos`, `/api/sos/send`, `/api/sos/:id/resolve`)
  - Live GPS tracking sessions & velocity/accuracy filtering (`/api/tracking/sessions`, `/points`, `/stop`)
  - Permission-gated, revocable share links (`/api/shares`, `/api/shares/:id/revoke`, `/api/public/shares/:token`)
  - Scheduled check-ins & automated missed-check-in escalation (`/api/check-ins`, `/api/check-in-schedules`)
  - Incident reports, magic-byte-verified evidence uploads (`/api/incidents`, `/api/evidence/upload-target`, `/api/evidence/:id/complete`), route alerts (`/api/route-alerts`), emergency directory (`/api/emergency-services`), and Nominatim geocoding (`/api/geocode/search`, `/reverse`).

### G. Travel Community (`Travel Community`, Port `5177`)
- Built with Next.js 16 (Turbopack), React 19, Framer Motion, Tailwind CSS v4, and IndexedDB (`idb`).
- **Routes:** `/` (launcher), `/community` (Forum, Reviews, Connect tabs + search & modals), and `/shorts` (`For You`, `Following`, `Nearby` short-form travel video feeds).

### H. ReAct AI & Voice SOS Agent (`AI_Agent`, Port `5180`)
- Built with lightweight **Python FastAPI + LangGraph (`StateGraph`)** + `uvicorn` + `httpx` + Pydantic (automatic Swagger UI at `/docs`).
- **Endpoints:**
  - `GET /api/agent/health` — Reports active engine (`langgraph-gemini`, `langgraph-ollama`, or `langgraph-deterministic`), live tools, and voice SOS fast-path availability.
  - `POST /api/agent/chat` — Executes a **LangGraph `StateGraph` ReAct (`Thought → Action → Observation`)** loop with live internet & SAFARA tools (`get_live_weather`, `get_destination_wiki`, `find_nearby_places`, `read_my_plan`, `update_trip_mode`, `get_emergency_helplines`, `search_travel`, `check_pnr`) or immediately triggers `safety_fast_path` when urgent phrases (`help`, `help help`, `emergency`, `sos`, `bachao`) are detected.
- **Lazy-Loaded Frontend Widget:** Code-split via `React.lazy()` in `Safety_Center` and `Smart_Planning` with a **60+ Senior Mode** toggle, speech readout (`speechSynthesis`), 1-tap `112`/`181` helplines, and continuous Voice SOS keyword spotting.

### I. Static Standalone Entries (`Leaderboard/`, `Login/`)
- Root `Leaderboard/index.html` and `Login/index.html` legacy standalone pages retained alongside the integrated workspace apps.

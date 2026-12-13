# SAFARA — Plan of Thought & Product Roadmap

This document captures the complete product thinking, traveler workflow, feature plans across every module in the platform, architectural trade-offs, and evolution roadmap behind **SAFARA**.

---

## 1. Core Problem & Vision

Modern travelers switch between fragmented tools: one app to discover destinations, another to search trains/flights/hotels, separate messaging apps to share live locations with family, and no unified emergency or verified local-community layer.

**SAFARA's plan** is to unify the entire travel lifecycle under one cohesive ecosystem while keeping each domain modular:
1. **Inspire & Onboard (`SAFARA-Landing-page`)** — Visual destination discovery across **29 Indian destinations** in 5 regions (North, East, West, South, and Islands) with 6 core smart-safety pillars, a 3-step onboarding flow (`Create Profile` → `Select Destination` → `Travel Safely`), and inline account authentication.
2. **Centralize Control (`Dashboard/SAFARA-Dashboard`)** — An auth-gated traveler hub (`/dashboard`, `/leaderboard`, `/profile`) that verifies the `safara_session` cookie before unlocking cross-app navigation.
3. **Plan Transparently (`Smart_Planning`)** — Multi-modal travel search (`Trains`, `Flights`, `Bus`, `Hotels`), rail utilities (`PNR Status`, `Running Status`, `Seat Availability`), and an interactive **Trip & Itinerary Planner** (`/travel-planning`) with daily schedules, 8-category budgeting, linked bookings, safety-first **Activated mode**, and honest official provider handoffs.
4. **Protect in Real Time (`Safety_Center`)** — A 4-tab emergency and monitoring suite featuring 3-second Press & Hold SOS, multi-language Voice SOS (`English`, `हिन्दी`, `मराठी`), live Leaflet GPS tracking with 4 map layers, revocable share links, scheduled check-ins with escalation, offline-capable incident reporting (`IndexedDB`), and verified India emergency helplines (`112`, `1363`, `181`).
5. **Connect Locally (`Travel Community`)** — Community forums, structured destination reviews (Safety, Value, Cleanliness), traveler matching/connect profiles, and vertical short-form travel video stories (`/shorts`).

---

## 2. End-to-End Traveler Journey

```mermaid
flowchart TD
    A["Discover India on Landing Page (:5173)\n29 Destinations across 5 Regions"] --> B{"Has Account?"}
    B -->|"No"| C["Register via Auth API (:5179)"]
    B -->|"Yes"| D["Sign In -> HttpOnly Session Cookie"]
    C --> D
    D --> E["Unlock SAFARA Dashboard (:5178/dashboard)\nDashboard / Leaderboard / Profile"]

    E --> F["Smart Planning (:5174)"]
    F --> F1["4-Mode Search: Trains / Flights / Bus / Hotels\n+ PNR, Train Status & Seat Availability"]
    F1 --> F2["Trip Planner (/travel-planning)\nItinerary, Budget, Bookings, Activated Safety Mode, Notes"]

    E --> G["Safety Center (:5175)"]
    G --> G1["Emergency SOS: 3s Hold + Voice SOS (EN/HI/MR)"]
    G1 --> G2["Live Monitoring: Leaflet Map, Tracking, Check-ins & Share Links"]
    G2 --> G3["Incident Reports (Offline IDB Queue) & Verified Contacts"]

    E --> H["Travel Community (:5177)"]
    H --> H1["/community: Forum, Reviews & Traveler Connect"]
    H --> H2["/shorts: For You, Following & Nearby Video Feeds"]

    E --> I["FastAPI ReAct AI & Voice SOS (:5180)"]
    I --> I1["60+ Senior Mode: Large Text, Voice Readout & Relaxed Trips"]
    I --> I2["Women's 1-Tap Safety + Voice 'Help Help' Fast-Path SOS"]
```

---

## 3. Detailed Module Plans (Live Platform Breakdown)

### A. Discovery & Smart Features (`SAFARA-Landing-page`)
- **Regional Destination Showcase:**
  - *North India:* Delhi, Kashmir, Ladakh, Manali, Shimla, Uttarakhand
  - *East India:* Assam, Bihar, Jharkhand, Manipur, Meghalaya, Mizoram, Nagaland, Odisha, Sikkim, Tripura, West Bengal
  - *West India:* Goa, Gujarat, Madhya Pradesh, Maharashtra, Rajasthan
  - *South India:* Andhra Pradesh, Karnataka, Kerala, Tamil Nadu, Telangana
  - *India's Islands:* Andaman & Nicobar, Lakshadweep
- **6 Smart Safety Pillars:** Geofencing Alerts, AI Risk Detection, Smart SOS, Authority Integration, Digital Tourist ID, Real-time Safety Intelligence.

### B. Trip & Itinerary Planning (`Smart_Planning`)
- **Multi-Modal Search & Rail Utilities:**
  - **Trains** (`SL`, `3A`, `2A`, `1A`, `CC`, `EC`; `General`, `Tatkal`, `Ladies`), **Flights** (`Economy`, `Premium Economy`, `Business`), **Bus**, and **Hotels**.
  - Dedicated tools for `/my-trips`, `/pnr-status` (10-digit PNR), `/train-status`, `/seat-availability`, and `/help`.
- **Interactive Trip Builder (`/travel-planning`):**
  - Supports destination templates (`Goa`, `Jaipur`, `Delhi`) and 4 travel paces/modes (`Balanced`, `Relaxed`, `Packed`, `Safety first`), plus mood ideas (*Goa Beach reset*, *Jaipur Heritage weekend*, *Delhi Capital city sprint*).
  - **Example Reference Trip (`SFR-2026-GOA-001` — Goa Golden Trip):**
    - 3-day itinerary (`12` stops covering morning landmarks, local markets, transit buffers, and signature dinners)
    - **8-Category Budget Tracker** (`₹40,000` budget / `₹37,250` estimated across Transport, Hotel/Stay, Food & Dining, Activities, Shopping, Local Transport, Tickets, and Emergency)
    - **5 Trip Workspace Tabs:** `Itinerary`, `Budget`, `Bookings`, `Activated mode` (check-ins, safer transit windows, document readiness, route awareness), and `Notes`
    - **Side Checklists:** Safety Center checklist, Documents checklist, Community tips, and Traveler Achievements.

### C. Traveler Safety Plan (`Safety_Center`)
- **Emergency SOS Tab:** 3-second hold SOS button, readiness checks (GPS, verified contacts, offline fallback), Flash/Vibration/Siren toggles, and Voice SOS supporting `English`, `हिन्दी`, and `मराठी`.
- **Live Monitoring Tab:** Leaflet map (`Street`, `Satellite`, `Terrain`, `Safety Zones` layers), distance/speed/accuracy/sync telemetry, battery & 4G status, revocable live location share links, check-in schedules with missed check-in escalation, offline map settings, and route deviation alerts.
- **Report Incident Tab:** Categorized reports (`Accident`, `Harassment`, `Theft`, `Unsafe Area`, `Medical`, `Other`) with severity (`Low`, `Medium`, `High`), photo/video/audio evidence upload, anonymous/authority-contact options, map pin picker, and IndexedDB offline queue fallback.
- **Emergency Contacts Tab:** Granular per-contact permissions (`sosAlerts`, `liveLocation`, `routeDeviation`, `tripCheckIns`, `batteryNetwork`, `incidentUpdates`), 48-hour contact verification invitations, test emergency alert, and verified India emergency numbers (`112` National Emergency & Ambulance, `1363` Tourist Helpline, `181` Women Helpline).

### D. Community & Shorts Plan (`Travel Community`)
- **`/community`:** Hero metrics (`1.2K Travelers Online`, `148 Discussions`, `83 Reviews`), **Forum** (`Questions`, `Safety`, `Destinations`, `Tips`, `Food` filters + post composer), **Reviews** (Safety, Value, Cleanliness scores + `Write Review` modal), and **Connect** (match %, travel dates, interests, `Connect`/`Requested`/`Message` states + profile editor).
- **`/shorts`:** Vertical video feed across `For You`, `Following`, and `Nearby` tabs with likes, comments, destination tags, and upload support.

---

## 4. Key Architectural Decisions & Trade-offs

1. **Decoupled Multi-App Workspace vs. Single Monolith:** Keeping each domain in its own app prevents failures or framework upgrades in one module (e.g., Next.js in Community vs. Vite/React in Safety Center) from impacting critical SOS workflows.
2. **Dedicated Auth Gateway (`scripts/auth-server.mjs`):** Uses `scryptSync` + `timingSafeEqual` and `HttpOnly; SameSite=Lax` cookies (`safara_session`) to gate Dashboard access cleanly without requiring an external database for local setup.
3. **Safety-First Backend Guarantees (`Safety_Center/server`):** Enforces `idempotency-key` headers on SOS/check-in/incident writes, Zod schema validation, magic-byte file verification for media uploads, `SHA-256` hashed verification/share tokens, and background retry/escalation jobs.
4. **Honest Provider Guardrails (`Smart_Planning`):** Explicitly separates `search`, `revalidate`, `checkout`, and allowlisted `handoff` routes (`Provider-safe handoff · URL-backed search · Demo data labelled · No fake live booking`) so SAFARA never fabricates partner booking confirmations.

---

## 5. Product & Engineering Roadmap

```mermaid
flowchart TB
    subgraph P1["Phase 1: Foundation (Completed)"]
        P1A["Multi-app workspace & root orchestrator"]
        P1B["Auth API with scrypt & session cookies"]
        P1C["Landing Page 29-destination showcase"]
    end

    subgraph P2["Phase 2: Core Domain Apps (Completed)"]
        P2A["Auth-gated Dashboard hub"]
        P2B["Smart Planning search, PNR, itinerary & budget"]
        P2C["Safety Center SOS, tracking, check-ins & Socket.IO"]
        P2D["Travel Community forum, reviews, connect & Shorts"]
    end

    subgraph P3["Phase 3: Production Scale (Planned)"]
        P3A["PostgreSQL persistence & JWKS production auth"]
        P3B["Live Twilio SMS, VAPID Web Push & partner booking APIs"]
        P3C["CDN media hosting for destination & shorts videos"]
    end

    P1 --> P2 --> P3
```

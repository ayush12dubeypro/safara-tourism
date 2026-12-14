# SAFARA Data Privacy, Security & Server Storage Checklist

This document provides the operational data-collection policy and pre-hosting compliance checklist for **SAFARA** (aligned with India's **Digital Personal Data Protection Act, 2023 [DPDP]** principles and OWASP web security controls).

---

## 1. Data Collection Inventory & Purpose Limitation

| Data Category | Exact Fields Collected | Storage Location | Purpose & Consent Basis |
| :--- | :--- | :--- | :--- |
| **Account & Identity** | Name, email address, E.164 phone number (`+91...`), OAuth provider (`password` / `google`) | `data/users.json` + `data/safara-auth.db` (`sessions`, `admin_sessions`) | Account creation, passwordless/Google login, session continuity, SMS/WhatsApp emergency contact readiness |
| **Credentials** | Per-user 16-byte random salt + 64-byte `scrypt` password hash | `data/users.json` (never sent to frontend or Admin UI) | Password verification only; plaintext passwords are never logged or stored |
| **Live Location & Telemetry** | Current GPS `lat`, `lon`, city/state label, optional WhatsApp/SMS share link | Browser memory (`navigator.geolocation`) & `Safety_Center/server/data/safety-center.json` (`trackingSessions`) | User-initiated Safety monitoring, nearby landmark lookup, and SOS location sharing |
| **Emergency & Safety Records** | Trusted contacts (name, phone, relation), SOS trigger source, incident reports, check-ins | `Safety_Center/server/data/safety-center.json` | User-triggered Voice SOS (`help` / `emergency`), live tracking, and incident reporting |
| **Travel Applications & Payments** | Saved trip plans (`saved_trips`), booking orders (`payment_orders`: amount INR, gateway, status, HMAC signature) | `Smart_Planning/server/data/smart-planning.db` | Itinerary persistence, partner fare comparison, and on-site SAFARA UPI / Razorpay verification |
| **Site Visit Telemetry** | Visited route `path`, pseudonymous `visitor_id`, user-agent string, ISO timestamp | `data/safara-auth.db` (`visits`) | Owner Analytics (`/admin`) visitor count and traffic monitoring |
| **AI Assistant History** | Recent chat turns (travel query + assistant response) | Browser `localStorage` (`safara_chat_history_v1`, `safara_dashboard_chat_v1`) | Instant resume across reloads without exhausting free LLM quota; user can clear anytime |

---

## 2. Pre-Launch Server & Privacy Compliance Checklist

### A. Consent & Notice (Before Collecting User Data)
- [ ] **Explicit Signup Notice**: Display a clear notice on the Sign-Up & Google Sign-In dialog explaining how email, phone number, and emergency contact details are used.
- [ ] **Optional Phone Consent for WhatsApp / SMS Alerts**: Clearly mark WhatsApp / SMS live-location triggers as user-initiated opt-in actions.
- [ ] **GPS Permission Prompt**: Only read `navigator.geolocation` for dashboard weather, nearby landmarks, or SOS when the user allows browser location permission.

### B. Access Control & Data Minimization
- [ ] **Separate Owner / Admin Authentication**: Owner analytics (`/admin`) uses a completely separate login endpoint (`/api/admin/login`) and isolated cookie (`safara_admin_session`), never traveler credentials.
- [ ] **Zero Secret Exposure in Admin Views**: Customer tables return `name`, `email`, `phone`, `provider`, and `createdAt` only — `passwordHash` and `salt` are stripped server-side.
- [ ] **Production Admin Password**: Replace the development fallback before public deployment by setting `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` in `.env`.
- [ ] **Cookie Security in Production**: Set `AUTH_COOKIE_SECURE=true` behind HTTPS so session cookies include the `Secure` + `HttpOnly` + `SameSite=Lax` flags.

### C. Retention, Deletion & Encryption
- [ ] **Data Retention Window**: Purge stale `visits` rows older than 90 days and closed `trackingSessions` older than 30 days on a scheduled cron job.
- [ ] **User Right to Erase**: Provide a support/account deletion workflow that removes user entries from `data/users.json`, invalidates active SQLite `sessions`, and clears `Safety_Center` trusted contacts upon verified request.
- [ ] **Database Backups & Encryption at Rest**: When moving off local SQLite/JSON onto managed hosting, store encrypted backups of `safara-auth.db` and `smart-planning.db` with restricted OS file permissions (`chmod 600` on Linux).
- [ ] **Never Commit `.env` Files**: Keep `.env`, `RAIL_API_KEY`, `GEMINI_API_KEY`, `RAZORPAY_KEY_SECRET`, and `ADMIN_PASSWORD` strictly out of Git commits.

### D. Network & DDoS Protection (Before Public Hosting)
- [ ] **TLS / Reverse Proxy**: Terminate HTTPS behind Cloudflare, Nginx, or Vercel/Render with strict origin checks (`CORS` allowlist in `AUTH_ALLOWED_ORIGINS`).
- [ ] **Shared Redis Rate Limiting (Hosted Multi-Instance Upgrade)**: Current rate limiters use bounded in-memory `Map` stores (`5,000` IP buckets). Before scaling to multiple hosted containers or handling high traffic, connect Upstash Redis (`REDIS_URL`) for distributed sliding-window throttling.
- [ ] **Payment Verification Secret**: Replace `PAYMENT_SANDBOX_SECRET` with live `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` (or `TWILIO_*` for automated server SMS/WhatsApp dispatch) and set `NODE_ENV=production` so test signature helpers are disabled.

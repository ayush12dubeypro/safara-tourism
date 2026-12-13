# SAFARA — Free Hosting & Google Play Console Guide

This guide explains how to host the lightweight SAFARA stack for **$0/month** and package the mobile-ready web app for **Google Play Console**.

---

## 1. Free Live Hosting Plan

| Service | Directory | Recommended Free Host | Build / Start Command |
| --- | --- | --- | --- |
| **Landing Page** | `SAFARA-Landing-page` | Vercel / Netlify / Cloudflare Pages | `npm run build` → `dist` |
| **Dashboard** | `Dashboard/SAFARA-Dashboard` | Vercel | `npm run build` |
| **Smart Planning Web** | `Smart_Planning` | Vercel / Cloudflare Pages | `npm run build` → `dist` |
| **Safety Center Web** | `Safety_Center` | Vercel / Cloudflare Pages | `npm run build` → `dist` |
| **Travel Community** | `Travel Community` | Vercel | `npm run build` |
| **FastAPI ReAct AI Agent** | `AI_Agent` | Render Free Tier / Hugging Face Spaces | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Auth / Planning / Safety APIs** | `scripts/auth-server.mjs`, `Smart_Planning/server`, `Safety_Center/server` | Render Free Web Services | `node ...` |

### Free LLM Configuration for `AI_Agent`
1. Create a free API key at Google AI Studio (`GEMINI_API_KEY`).
2. Set `GEMINI_API_KEY` on your FastAPI host (`GEMINI_MODEL=gemini-2.5-flash`).
3. If `GEMINI_API_KEY` is omitted, `AI_Agent` automatically uses its built-in deterministic ReAct tool router (`safety_fast_path`, `get_emergency_helplines`, `search_travel`, `check_pnr`, `senior_plan_guidance`) with zero external dependencies.

---

## 2. Keeping Initial Load Fast & Lightweight

- The **SAFARA ReAct AI & Voice SOS** assistant (`SafaraAssistantWidget`) is split with `React.lazy()` and `<Suspense fallback={null}>` so it does not increase the initial page load path.
- Voice SOS (`"help"`, `"help help"`, `"emergency"`, `"bachao"`, `"help safara"`) runs locally via the browser Web Speech API and immediately activates `Safety_Center` SOS without waiting for an LLM round-trip.

---

## 3. Publishing to Google Play Console

### Option A: Trusted Web Activity (TWA via Bubblewrap — Smallest APK/AAB)
1. Deploy your HTTPS frontend (e.g., `Safety_Center` + `Smart_Planning` with a valid PWA `manifest.webmanifest` and service worker).
2. Install Bubblewrap and generate the Android project:
   ```powershell
   npm i -g @bubblewrap/cli
   bubblewrap init --manifest https://<your-domain>/manifest.webmanifest
   bubblewrap build
   ```
3. Upload the generated signed `.aab` (Android App Bundle) to **Google Play Console**.

### Option B: Capacitor Native Wrapper (For Native Hardware Permissions)
1. Build the lightweight static bundle (`npm run build` → `dist/`).
2. Wrap with `@capacitor/core` and `@capacitor/android`:
   ```powershell
   npx cap init SAFARA com.safara.tourism --web-dir dist
   npx cap add android
   npx cap sync
   ```
3. Open `android/` in Android Studio → **Build > Generate Signed Bundle / APK** → upload `.aab` to **Google Play Console**.

*(Note: Google Play Console requires a one-time $25 Google Play Developer registration fee and completion of Google Play's Data Safety / Location & Microphone permission declarations.)*

# Gasha (Smart Calc) — GBV Reporting & Support Platform

A privacy-first, web-only Progressive Web App (PWA) and REST API designed for **Ethiopia** to help Gender-Based Violence (GBV) survivors and bystanders report incidents safely, access 72-hour emergency medical care (HIV PEP), locate One-Stop Centers, and communicate silently with verified responders.

---

## Key Features

### Side A — Survivor & Bystander Portal (`/` — Disguised as **Smart Calc**)
- **Stealth Camouflage:** Opens as a working 3D glassmorphic calculator (`Smart Calc`). Entering **`1995=`** unlocks the Gasha Vault strictly in React memory (zero `localStorage`, `sessionStorage`, or `history.pushState` traces).
- **Panic Quick Exit:** Pressing `Escape`, triple-tapping, or switching browser tabs immediately wipes in-memory state and resets the calculator.
- **Anonymous Reporting & Dual-PIN Coercion Defense:** Client-side AES-256-GCM encrypted descriptions, `GSH-XXXX-XXXX` case codes, primary 4-digit PIN + optional Duress PIN, `is_minor` child-protection flag, and `is_phone_monitored` safety lock.
- **72-Hour HIV PEP Critical Alert:** Automatically flags recent sexual violence (`<= 72h`) for priority clinical triage.
- **Quick SOS & Ethiopian Hotlines:** Live self-destructing GPS beacon (`/sos/:token`) + 1-tap speed-dials (`991` Police, `907` Ambulance, `7711` EWLA Legal Aid, `952` Wegen Health/PEP) + synced Safety Plan trusted contacts.
- **Accessibility & Languages:** English (`EN`), Amharic (`አማ`), Afaan Oromoo (`OM`), `System / Light / Dark` themes, and **Private Audio** full-screen reader support.

### Side B — Stakeholder & Responder Portal (`/responder`)
- **Consent-Gated Access:** Stakeholders (`medical_staff`, `legal_officer`, `police_officer`, `shelter_coordinator`, `psychosocial_counselor`, `super_admin`) can only view and message cases where the survivor granted consent for their domain. `policy_analyst` is strictly blocked from individual messaging (`403`).
- **Role & Institution Attribution:** Responder messages appear in the survivor's Case Inbox with verified role and institution badges (e.g. *One-Stop Center • Medical Care*, *EWLA • Free Legal Aid*).
- **30-Minute SLA Referrals & Analytics:** Interactive KPI dashboard, SVG charts, case status updates, and `super_admin` stakeholder registration.

---

## Local Development

### 1. Backend (`server/`)
```powershell
cd server
npm install
npm run dev
```
Ensure `server/.env` contains `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATA_ENCRYPTION_KEY`.

To seed demo responder accounts in Supabase Auth & `public.responders`:
```powershell
cd server
node scripts/seed-responders.js
```

### 2. Frontend (`client/`)
```powershell
cd client
npm install
npm run dev
```
- **Smart Calc / Survivor Vault:** `http://localhost:5173/` (type `1995=` for Vault, `9999=` for Responder Portal)
- **Responder Portal:** `http://localhost:5173/responder`

---

## Deployment (Render + Vercel)

- **Backend (Render):** Configured via [`render.yaml`](render.yaml) (`rootDir: server`, `node src/index.js`). Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATA_ENCRYPTION_KEY`, and `CORS_ORIGIN`.
- **Frontend (Vercel):** Configured via [`client/vercel.json`](client/vercel.json) (`rootDir: client`, `npm run build`, output `dist`). Set `VITE_API_BASE_URL=https://<your-render-url>/api`.

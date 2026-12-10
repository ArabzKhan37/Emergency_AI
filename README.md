# RELIEFGRID AI

> **"Smarter Coordination. Faster Relief. Safer Deliveries."**

RELIEFGRID AI is an AI-powered emergency response and supply-chain coordination platform designed to accelerate essential relief distribution during floods, natural disasters, and supply disruptions.

---

## Core Features

1. **Command Operations Dashboard** — Real-time overview metrics (active emergencies, relief requests, unreserved supplies, active fleet, completed and pending deliveries), live tactical map, weather telemetry, emergency activity feed, and pending operator approvals.
2. **Five Collaborating AI Agents** — Shared 10-step orchestration pipeline:
   - **Disaster Monitoring Agent**: Tracks weather conditions (Open-Meteo API + fallback), severe weather thresholds, and affected hazard zones.
   - **Supply Discovery Agent**: Scans regional suppliers, unreserved inventory, and low-stock shortage alerts across 6 essential resource categories.
   - **Route Optimization Agent**: Evaluates candidate routes (Google Routes API proxy + local hazard-aware fallback) avoiding modeled hazard zones, explicitly communicating route uncertainty.
   - **Fleet Coordination Agent**: Matches available vehicles by capacity and type, tracks simulated movement or opt-in browser GPS, and updates delivery states.
   - **Command & Coordination Agent**: Prioritizes requests with a transparent priority score, synthesizes supplier/vehicle/route rationale, and enforces an operator approval gate prior to external dispatch.
3. **Resource Optimization & Safety Guards** — Prevents over-allocation below reserved stock, blocks closed suppliers, prevents assigning unavailable/undersized vehicles, and prevents duplicate delivery assignments.
4. **Gemini AI Emergency Operations Assistant** — Grounded strictly in live application state (via Firebase Cloud Functions `/api/ai-assistant` or local deterministic fallback) to answer operational questions without fabricating metrics.
5. **10 Functional Navigation Pages** — Command Dashboard, Emergency Management, Live Monitoring Map, AI Agent Control Center, Supplier Management, Inventory Management, Vehicle Management, Delivery Coordination, Analytics & Reports (Recharts), and Settings.
6. **Accessibility & Security First** — Non-color-only severity/status badges (icons + text), semantic landmarks, keyboard focus indicators, server-side secret isolation, and Firestore security rules.

---

## Architecture Overview

```
React + Vite + TypeScript + Tailwind + Recharts + Lucide
  ├── src/engine/optimization.ts      # Pure priority scoring, geo-math, validation & route hazard filtering
  ├── src/agents/orchestrator.ts        # 5-agent collaborative 10-step workflow
  ├── src/services/weatherService.ts    # Open-Meteo live telemetry + Demo fallback
  ├── src/services/mapsService.ts       # Google Maps JS API + Routes proxy + Demo Tactical Map
  ├── src/services/geminiService.ts     # Gemini backend proxy + strictly grounded local responder
  ├── src/services/firebase.ts          # Firebase Auth & Firestore sync + Local Demo Mode fallback
  └── functions/src/index.ts            # Firebase Cloud Functions (/api/ai-assistant, /api/routes)
```

---

## Local Setup Instructions

### Prerequisites
- Node.js 20+ and npm
- (Optional) Firebase CLI if deploying Cloud Functions & Firestore Rules

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
The application runs immediately in **Demo Mode** at `http://localhost:5173` without requiring external API keys.

### 3. Run Tests & Production Build
```bash
npm run lint
npm test
npm run build
```

---

## API & Firebase Configuration (Optional Live Mode)

1. Copy `.env.example` to `.env.local` and provide public client config (if using Firebase Hosting/Auth or Google Maps JS):
   - `VITE_GOOGLE_MAPS_API_KEY`
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, etc.
2. Never put `GEMINI_API_KEY` or `GOOGLE_ROUTES_API_KEY` in `VITE_*` client variables. Set them as server-side secrets for Firebase Cloud Functions:
   ```bash
   cd functions
   npm install
   firebase functions:secrets:set GEMINI_API_KEY
   firebase functions:secrets:set GOOGLE_ROUTES_API_KEY
   firebase deploy --only firestore:rules,functions,hosting
   ```

---

## Demo Instructions

When launched without API keys, RELIEFGRID AI loads a clearly labeled **Simulated Coastal Basin Flash Flood** scenario:
- **1** active Flood emergency across **3** affected wards (Riverside Ward 4, Delta Lowlands Camp, Harbor East Shelter)
- **5** regional suppliers stocking Drinking Water, Food Packets, Medicines, First-Aid Kits, Blankets, and Emergency Equipment
- **5** delivery vehicles (4 Available, 1 In Transit)
- **4** relief requests (including urgent Drinking Water and Food Packets)

**Walkthrough:**
1. Open **Command Dashboard** and click **Run 5-Agent Coordination Workflow**.
2. Inspect the generated **Agent Activity Feed** and **Pending Operator Approvals** in the AI Operations Panel (or **AI Agent Control Center**).
3. Click **Approve Plan**, then visit **Delivery Coordination** to progress status (`Approved` → `Assigned` → `In Transit` → `Delivered`) and watch the fleet & inventory update automatically.
4. Ask the **Gemini Operations Assistant** any operational question (e.g., *"Which suppliers have available drinking water?"* or *"Which emergency needs immediate attention?"*).
5. Click **Sync Open-Meteo Weather** to fetch live meteorological telemetry for the active emergency coordinates (or observe the Demo Fallback if offline).

---

## GitHub Submission Checklist

- [ ] Repository is **PUBLIC** on GitHub
- [ ] Submission URL ends in `.git` (e.g., `https://github.com/USERNAME/RELIEFGRID-AI.git`)
- [ ] Exactly **one** branch exists: `main`
- [ ] Repository size is **under 10 MB** (`node_modules`, `dist`, `.env*`, and build artifacts excluded via `.gitignore`)
- [ ] No API keys, credentials, or secrets committed

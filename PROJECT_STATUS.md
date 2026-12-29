# BIFROST (FH-3) — Current Project Status & System Overview

**Last Updated:** 2026-12-30  
**Repository / Track:** `bifrost-fh3` — INCURSION 2027 (Track 3 FH-3: Disaster Compensation Claim Reconstruction Using Geospatial Evidence)  
**Target Event Scenario:** Solapur District — Sina River Floods (`13–28 Sep 2025`, 12 synthetic farm claims)

> **Decision Support Only:** BIFROST organizes geospatial and witness evidence into tamper-evident draft dossiers. It never proves legal ownership, approves or rejects relief, or computes payout amounts. The authorised officer decides.

---

## 1. The Gist (What This Project Does)

When floods destroy paper land records—or when tenant/sharecropper farmers lack formal lease documents—standard relief workflows leave them stranded. **BIFROST** helps field volunteers and district officers reconstruct evidence for crop-loss claims by combining:

1. **Multi-temporal satellite signals** (Sentinel-2 optical NDVI crop history with honest cloud-masked gaps + Sentinel-1 SAR floodwater share percentage).
2. **Guided field parcel mapping** (Leaflet boundary capture with area checks and geometric overlap detection).
3. **Bilingual community witnesses** (single-use 6-digit Marathi/English mobile attestation links for 2 neighbours + 1 village official).
4. **Transparent deterministic scoring** (7 explicit weighted rules, zero black-box ML, and zero automatic rejections).
5. **Tamper-evident closing loop** (downloadable A4 Draft Claim PDF + QR code linked to a browser Web Crypto SHA-256 hash chain).

---

## 2. Current Status (As of Now)

### Architecture Mode
- **Currently a self-contained Client-Side SPA** built with **React 19, TypeScript, Vite 8, and Tailwind CSS 3.4** (`package.json`).
- **No active backend server in this repo:** Previously tested FastAPI / PostGIS / Supabase files are not present in `bifrost-fh3`. All claim state, geospatial overlays, scoring, PDF generation, and SHA-256 hash chains run directly inside the browser.
- **Persistence:** Application state (claims, witness invites, custom officer weights, decisions, and SHA-256 ledgers) persists in `localStorage` under the key `bifrost_fh3_v1` with a top-bar **Reset** button to restore initial data cleanly.
- **Build & Type Check Status:**
  - `npx tsc --noEmit` → **Passing (0 errors)**
  - `npm run build` (`tsc -b && vite build`) → **Passing** (outputs production static bundle to `dist/` and uses `vercel.json` SPA rewrites so direct URLs like `/claims/CLM-009` and `/verify/CLM-009` resolve on Vercel).
- **Git Working Tree State:** Currently on local `main` (based on commit `b3253f0`) with local uncommitted cleanup modifications in `src/` (fake auto-play demo modals removed, flagship `CLM-009` end-to-end flow wired, and `localStorage` persistence added). `origin/main` has not been pushed with these local changes yet.

### What Is Real Client-Side vs. Synthetic
| Capability | Current Implementation | Status |
| :--- | :--- | :--- |
| **Rule-based Completeness Scoring** | Real deterministic engine in `src/lib/scoring.ts` | Live |
| **Cryptographic Integrity Chain** | Real browser `crypto.subtle.digest('SHA-256', ...)` sorted-key hash chain in `src/lib/ledger.ts` | Live |
| **PDF Dossier + QR Export** | Real client-side PDF generation via `jsPDF` + `qrcode.react` in `src/lib/pdfPacket.ts` | Live |
| **Satellite Map & Parcel Geometry** | Real `react-leaflet` map + Esri World Imagery / OpenStreetMap tiles + interactive Split-Scan slider (`src/components/ParcelMap.tsx`) | Live UI, static synthetic metrics |
| **Sentinel-1 SAR & Sentinel-2 NDVI Data** | Pre-loaded realistic Solapur cohort dataset (`src/data/syntheticSolapur.ts`, 12 synthetic claims); no live Copernicus STAC calls from frontend | Synthetic / Curated |
| **Field Intake & Witness Attestation** | Stateful creation, overlap calculation, separation-of-duties validation, and single-use code consumption in `AppContext.tsx` | Live in-browser (`localStorage`) |
| **Daily Public Hash Anchor** | UI displays simulated `anchors.txt` anchor reference (`VerifyPage.tsx`) | Simulated label |

---

## 3. How It Works End-to-End Right Now

### A. Active Routes & Screens (`src/App.tsx`, `src/context/AppContext.tsx`)

Both navbar tab clicks and direct browser URL paths are synchronized via `window.history.pushState`:

1. **`/` — Overview (`src/pages/Overview.tsx`)**
   - Clean white GovTech landing screen featuring animated `BlurText` heading, `TopographicBg`, interactive WebGL 2 3D `GlassCube` (`src/components/ui/glass-cube.tsx`), 3 context stat cards, 4-step workflow strip, and the full-width **Evidence Convergence Pipeline** targeting `CLM-009`.
   - Primary CTA (**Inspect Flagship Case (CLM-009)**) opens `CLM-009` directly in the workbench; secondary CTA opens **Officer Queues**.

2. **`/queues` — Officer Queues (`src/pages/Dashboard.tsx`)**
   - Live KPI cards (`CountUp`) computed from state: Total Claims (`12` default), Ready for Officer Review, Needs More Evidence, Needs Field Help.
   - **3 Fairness-First Tabs:**
     - **Review Queue:** Ranked descending by completeness score.
     - **Field-Help Queue:** Surfaces `< 40%` completeness or missing-boundary claims sorted by longest `waitingDays` first (e.g., `CLM-022`, `30%`, verbal-lease tenant waiting 6 days) so poorly documented farmers are helped rather than rejected.
     - **Flagged / Overlap Alerts:** Isolates blocking flags such as `CLM-040` (`24%` parcel overlap).
   - Includes search, filter chips (`All`, `Tenants Only`, `Flooded`, `Hilltop Control`, `Blocking Flags`), and a **+ New Disaster Event** modal that logs events to the SHA-256 ledger.

3. **`/claims/:id` — Claim Workbench (`src/pages/ClaimWorkbench.tsx`)**
   - Defaults to flagship claim **`CLM-009`** (`Farmer B (Synthetic)`, Sina Kolegaon, `1.17 ha` Tur tenant plot, starts at `80%` completeness with formal lease missing and Neighbour #2 pending).
   - **Left Column:**
     - Interactive Leaflet map (`ParcelMap.tsx`) with `Satellite Parcel`, `Before vs After Split-Scan` (draggable Emerald pre-flood NDVI vs Cyan post-flood SAR overlay showing `Share of parcel showing water on pass of 2025-09-30: 68.1%`), `SAR Flood Layer (-16 dB)`, and `NDVI Vegetation Layer` modes, plus Esri / OSM / Bhuvan base layer toggle and `Re-Run Satellite Analysis` ledger logging.
     - Multi-season NDVI chart (`NdviChart.tsx`) plotting cloud-masked August dates as explicit `null` gaps (never `0`).
   - **Right Column:**
     - Deterministic SVG completeness ring & 7-row checklist (`ScoringPanel.tsx`) with expandable **Officer Weight Tuner** sliders that recompute score and band immediately.
     - 3-card **Witness Attestations** view with a direct **`Attest (482916)`** button when Neighbour #2 is pending on `CLM-009`.
     - Dedicated amber **Uncertainties & Limitations** card.
     - **`Generate Draft Claim Packet (PDF + QR)`** button creating and downloading a 1-page A4 institutional PDF + QR code and sealing a `PACKET_SEALED` block.
     - **`Record Authorised Officer Decision`** form enforcing a written reason (`>= 5` characters), displaying the saved decision, and logging `OFFICER_DECISION_RECORDED` to the ledger.

4. **`/intake` — Field Intake (`src/pages/VolunteerIntake.tsx`)**
   - 4-step assisted onboarding for phone-less / verbal-lease farmers:
     1. Farmer profile, tenure radio (`Owner`, `Tenant (Verbal Lease)`, `Sharecropper`), Assisted Entry toggle, mandatory explicit Consent checkbox.
     2. Click-to-draw Leaflet polygon map (plus **Use Sample Sina Floodplain Plot** helper), live hectare calculation (`< 0.2 ha` low-reliability warning), and real geometric overlap check against existing claims.
     3. Satellite evidence attachment step creating the new claim and its initial SHA-256 ledger.
     4. Generation of 3 single-use QR + 6-digit witness invites (`2 Neighbours + 1 Official`) with separation-of-duties enforcement and quick-open links to Mobile Attest.

5. **`/attest` & `/attest/:token` — Mobile Attest (`src/pages/AttestPage.tsx`)**
   - High-contrast smartphone shell with **`मराठी | English`** toggle and 48px touch controls.
   - Accepts 6-digit single-use codes (default flagship code **`482916`** for `CLM-009`, Neighbour #2).
   - Submitting appends a verified attestation, updates `CLM-009` live from **`80%` to `85%`**, marks the single-use invite consumed (re-checking shows `"One-Time Link Already Used"`), enforces separation-of-duties checks, and appends a SHA-256 ledger event.

6. **`/verify` & `/verify/:packetId` — QR Verify (`src/pages/VerifyPage.tsx`)**
   - Public zero-PII integrity checker: displays only event types, timestamps, truncated `prevHash`/`hash` digests, Packet SHA-256, and Ledger Head (claimant names, phone numbers, and witness notes are withheld).
   - Interactive **`Test Tamper Detection (Mutate Row #2)`** mutates row #2 without re-hashing and re-runs `verifyChain()`, flipping the shield from green (`INTACT • ALL SHA-256 HASHES VERIFIED`) to red (`TAMPER DETECTED AT LEDGER ROW #2 — CHAIN BROKEN`) with downstream dashed-red connectors; **`Restore Verified Ledger`** rebuilds the verified chain.

---

## 4. Core Deterministic Logic & Flagship Test Cases

### Deterministic Rule Engine (`src/lib/scoring.ts`)
- **Default Weights (Total 100):** `claimant: 10`, `parcel: 15`, `tenure: 15`, `pre_crop: 20`, `post_damage: 20`, `officer_attest: 10`, `neighbour_attest: 10`.
- **States:** `present` (`1.0x`), `partial` (`0.5x`), `missing` (`0.0x`), `na` (excluded from denominator).
- **Readiness Bands (never outputs "REJECTED"):**
  - `score >= 75 && !blocked` → `READY FOR OFFICER REVIEW`
  - `score >= 40` (or held by `overlapping_parcel` / `contradicting_attestations`) → `NEEDS MORE EVIDENCE`
  - `score < 40` → `NEEDS FIELD HELP`

### Key Reference Claims in `src/data/syntheticSolapur.ts` (12 Claims Total)
- **`CLM-009` (Flagship Case):** Sina Kolegaon tenant parcel (`1.17 ha` Tur), `68.1%` SAR floodwater on `2025-09-30` pass, 2 August optical dates cloud-masked (`null`), formal lease missing, starts at **`80%`** and updates to **`85%`** upon Neighbour #2 attestation (`482916`).
- **`CLM-044` (Negative Control):** Uplai Ridge hilltop Jowar parcel (`1.20 ha`), `0.0%` SAR floodwater on `2025-09-30` pass, stable NDVI (`0.60 → 0.59`), proving no false-positive flood detection.
- **`CLM-022` (Fairness Queue Case):** Verbal-lease tenant, missing drawn parcel boundary, `30%` completeness (`NEEDS FIELD HELP`), waiting `6` days.
- **`CLM-040` (Blocking Overlap Case):** `24%` geometric overlap with adjacent parcel (`overlapping_parcel` blocking flag).

---

## 5. Key File Map (`src/`)

```text
src/
├── App.tsx                  # Route switcher (overview, queues, workbench, intake, attest, verify)
├── context/AppContext.tsx   # Global React context, localStorage persistence, URL sync, WebCrypto ledgers
├── data/syntheticSolapur.ts # 12 synthetic Solapur Sina River claims (CLM-009, CLM-044, CLM-022, etc.)
├── lib/
│   ├── scoring.ts           # Deterministic 7-rule evidence scoring & 3 non-rejecting bands
│   ├── ledger.ts            # Canonical JSON + Web Crypto SHA-256 chain + verifyChain + tamperRow
│   └── pdfPacket.ts         # jsPDF 1-page institutional draft claim packet + QR embedding
├── components/
│   ├── Layout.tsx           # Spectral bar, utility strip (A-/A/A+, EN/मराठी, Reset), guardrail bar, RevealText footer
│   ├── ParcelMap.tsx        # React-Leaflet map + split-scan slider + Esri/OSM/Bhuvan layers
│   ├── NdviChart.tsx        # Multi-season NDVI profile chart with null cloud gaps
│   ├── ScoringPanel.tsx     # Score ring, 7-item checklist, live weight override sliders
│   ├── StatusBadge.tsx      # Semantic readiness band pills
│   └── ui/                  # GlassCube (WebGL2), RevealText, BifrostLogo, BlurText, CountUp, SpotlightCard, TopographicBg
└── pages/                   # Active routes: Overview, Dashboard, ClaimWorkbench, VolunteerIntake, AttestPage, VerifyPage
```

---

## 6. Notes & Housekeeping Items
1. **Uncommitted Local Cleanup:** Changes from removing fake auto-play demo overlays (`BootSplash`, `DemoDirector`, `MetricsModal`) and wiring `CLM-009` + `localStorage` persistence are verified locally (`npx tsc --noEmit` and `npm run build` pass), and have not yet been committed/pushed to `origin/main`.
2. **Legacy Unused Files in `src/pages/`:** Older alternate page files (`OverviewPage.tsx`, `QueuesPage.tsx`, `WorkbenchPage.tsx`, `FieldIntakePage.tsx`, `MobileAttestPage.tsx`, `QrVerifyPage.tsx`) remain in `src/pages/` untouched and are not imported by `src/App.tsx`.
3. **README Sync:** [README.md](./README.md) still references `Run Live Demo` / `DemoDirector` from commit `0bb898e` and can be updated if you commit the current state.
4. **Data Scope:** All satellite series, claimant labels, and attestations are curated/synthetic client-side data; connecting live Planetary Computer STAC / PostGIS storage later requires re-introducing a backend API service.

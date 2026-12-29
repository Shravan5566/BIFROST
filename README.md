<p align="center">
  <img src="./public/bifrost-logo.png" alt="BIFROST" width="210" />
</p>

<p align="center">
  <strong>Disaster Compensation Claim Reconstruction Using Geospatial Evidence</strong><br />
  <sub>INCURSION 2027 · Track 3 (FH-3) · Multi-Region India Decision Support (Floods &amp; Agricultural Fires)</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0284C7?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-0F172A?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-WebGL-059669?style=flat-square" alt="Three.js" />
  <img src="https://img.shields.io/badge/Leaflet-Satellite-0284C7?style=flat-square" alt="Leaflet" />
  <img src="https://img.shields.io/badge/SHA--256-WebCrypto-D97706?style=flat-square" alt="SHA-256 WebCrypto" />
</p>

---

> **Decision Support Only:** BIFROST organizes satellite observations and witness attestations into tamper-evident draft dossiers. It **never** proves legal ownership, approves or rejects relief claims, or computes payout amounts. **The authorised officer decides.**

---

## Current Capabilities

- **Interactive 3D Terrain Diorama (`Three.js`)** — Daylight WebGL farmland slab on `/` featuring a sculpted river channel, upland ridge, orbiting Sentinel satellite scanning cone, `Flood · SAR` / `Fire · FIRMS` mode switch, timeline scrubber (`0–100%`), and 3D witness attestation pins.
- **Before / After Satellite Split-Scan (`Esri Imagery + Canvas Rasters`)** — Draggable split comparator on `/` and inside the Claim Workbench comparing natural optical Sentinel-2 NDVI canopy (`BEFORE`) against dark monochrome Sentinel-1 C-band SAR backscatter with shoreline-contoured floodwater or NASA FIRMS burn-scar hotspots (`AFTER`).
- **Ripple-Animated Verification QR Codes (`uqr` + `jsPDF`)** — Every live QR code ripples into view on screen and encodes real verification/attestation routes (`/verify/:id`, `/attest/:code`), paired with one-click 1-page institutional PDF dossier export.
- **Fairness-First Dual Queues & Deterministic Scoring** — Separates `Review Queue` (completeness descending) from `Field-Help Queue` (longest wait descending) so undocumented tenant farmers are routed to field assistance rather than rejected; transparent live rule-weight sliders with zero black-box ML.
- **Bilingual Community Intake & Hash-Chained Audit Ledger** — 4-step guided parcel intake with overlap checks, single-use `मराठी | English` witness invites, and a browser WebCrypto `SHA-256` append-only event chain with interactive row-tamper testing.

---

## Quick Setup

### Prerequisites
- **Node.js** `18+` (`20+` recommended)
- **npm** `9+`

### Run Locally

```powershell
# 1. Clone the repository
git clone https://github.com/Shravan5566/BIFROST.git
cd BIFROST

# 2. Install dependencies
npm install

# 3. Start the Vite dev server
npm run dev
```

Open **`http://localhost:5173`**.

### Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview the production `dist/` build locally |
| `npm run lint` | Run Oxlint across `src/` |

---

## Role Access & Demo Accounts

Open **`/login`** (or click **Sign In to Governance Portal** on `/`) to sign in manually or via 1-click **Quick Demo Role Access**:

| Role | Email | Password | Default Route & Scope |
| :--- | :--- | :--- | :--- |
| **District Admin** | `admin.solapur@bifrost.gov.in` | `admin123` | `/admin` · District benchmarks, 3-season NDVI insights, queues (read-only on decisions), field tools, verifier |
| **Authorised Officer** | `officer.mohol@bifrost.gov.in` | `officer123` | `/queues` · Triage queues, Split-Scan Claim Workbench, rule weights, PDF+QR sealing, formal decisions |
| **Farmer / Volunteer** | `farmer.kolegaon@bifrost.gov.in` | `farmer123` | `/farmer` · Plain-language claim status, 4-step parcel intake, bilingual `मराठी / EN` witness attestation |

**Unauthenticated Routes:** `/` (Overview), `/login`, and `/attest/:token` (direct single-use invite links such as `/attest/demo-n2-token`).  
**Signed-In Shared Verification Route:** `/verify` and `/verify/:packetId`.

> All records (`CLM-009`, `CLM-044`, `CLM-022`, etc.) use strictly synthetic persona labels, masked phone numbers, and sample Solapur / Assam / Vidarbha datasets stored locally in browser `localStorage` (`bifrost_fh3_v1`, `bifrost_auth_v1`).

---

## Walkthrough Order

1. **Overview (`/`):** Rotate the 3D `GeoTerrainDiorama` (switch `Flood · SAR` / `Fire · FIRMS`, scrub the timeline) and drag the **Before / After Satellite Parcel Scan** divider below the pipeline.
2. **District Admin (`/admin`):** Compare **Manual Paper Baseline vs. BIFROST** metrics and switch regional cohorts in the **Multi-Season NDVI Chart**.
3. **Officer Workbench (`/queues` → `CLM-009`):** Inspect the synced Leaflet **Before / After Split-Scan** (`68.1%` SAR water on `2025-09-30`), August cloud-masked `null` gaps, live rule-weight sliders, and **Generate Draft Claim Packet (PDF + QR)**.
4. **Bilingual Attestation (`/attest/demo-n2-token`):** Submit Neighbour #2's `मराठी | English` statement using code **`482916`** to update `CLM-009` live (`80%` → `85%`) and seal a new SHA-256 block.
5. **QR & Tamper Verifier (`/verify/CLM-009`):** Trigger **Mutate Row #2** to observe the SHA-256 chain fracture, then **Restore Verified Ledger**.

---

## Architecture

```text
src/
├── components/
│   ├── ui/                        # GeoTerrainDiorama (Three.js), beui-qr-code (Ripple QR), SlideTabs, BifrostLogo
│   ├── Layout.tsx                 # Role-scoped SlideTabs header, EN | मराठी toggle, decision-support banner
│   ├── ParcelMap.tsx              # Leaflet multi-pane satellite map + coordinate-locked Before/After split-scan
│   ├── SatelliteSplitScanCard.tsx # Standalone Before/After Flood & FIRMS comparator card on Overview
│   ├── NdviChart.tsx              # Multi-season Sentinel-2 NDVI chart with null cloud gaps
│   ├── ScoringPanel.tsx           # Deterministic rule-weight sliders & 7-item evidence breakdown
│   └── RegionalInsightsSection.tsx # Pilot baseline comparison & village multi-season NDVI charts
├── context/AppContext.tsx         # RBAC auth, localStorage state persistence, ledger orchestration
├── data/syntheticSolapur.ts       # Synthetic sample claims, multi-region NDVI baselines, benchmarks
├── lib/
│   ├── satelliteRaster.ts         # Deterministic Canvas NDVI / SAR flood shoreline / FIRMS raster generator
│   ├── scoring.ts                 # Transparent rule engine (no ML; never outputs "REJECTED")
│   ├── ledger.ts                  # Canonical JSON + WebCrypto SHA-256 hash chain
│   └── pdfPacket.ts               # jsPDF 1-page draft dossier with embedded QR & hashes
└── pages/                         # Overview, LoginPage, AdminDashboard, Dashboard, ClaimWorkbench, FarmerPortal, VolunteerIntake, AttestPage, VerifyPage
```

---

## Vercel Deployment

Pre-configured via [vercel.json](./vercel.json) with SPA fallback rewrites (`/(.*) -> /index.html`). Push to GitHub and import into [vercel.com/new](https://vercel.com/new) — no server environment variables required.

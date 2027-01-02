<div align="center">

<img src="./public/bifrost-logo.png" alt="BIFROST Logo" width="230" />

<h1>BIFROST</h1>

<p><strong>Disaster Compensation Claim Reconstruction Using Geospatial Evidence</strong></p>

<p>
  <sub>INCURSION 2027 &nbsp;•&nbsp; Track 3 Final Hour (FH-3) &nbsp;•&nbsp; Nationwide India Decision-Support Platform (Floods &amp; Agricultural Fires)</sub>
</p>

<p>
  <a href="https://bifrost-puce-one.vercel.app/">
    <img src="https://img.shields.io/badge/LIVE_DEMO-bifrost--puce--one.vercel.app-059669?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" />
  </a>
  <a href="https://www.youtube.com/watch?v=7hwWyZ2Epxk">
    <img src="https://img.shields.io/badge/WATCH_VIDEO-YouTube_Demo-DC2626?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch Demo Video on YouTube" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-0284C7?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-0F172A?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 7" />
  <img src="https://img.shields.io/badge/Vite-8-059669?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Three.js-WebGL-0F172A?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Leaflet-Satellite-0284C7?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/SHA--256-WebCrypto-D97706?style=flat-square" alt="SHA-256 WebCrypto" />
</p>

</div>

---

> **Decision Support Only — Mandatory Scope Notice**  
> BIFROST organizes geospatial observations and community witness statements into tamper-evident draft dossiers. It **never** proves legal land ownership, approves or rejects relief claims, or calculates compensation payout amounts. **The authorised officer always decides.**

---

## Demo Video

<div align="center">
  <a href="https://www.youtube.com/watch?v=7hwWyZ2Epxk">
    <img src="https://img.youtube.com/vi/7hwWyZ2Epxk/maxresdefault.jpg?v=2" alt="Watch the BIFROST Demo Video on YouTube" width="680" />
  </a>
  <br />
  <sub>Click thumbnail or <a href="https://www.youtube.com/watch?v=7hwWyZ2Epxk"><strong>watch the full walkthrough on YouTube →</strong></a></sub>
</div>

---

## Live Deployment & Quick Links

| Portal / Screen | Direct Link | Access |
| :--- | :--- | :--- |
| **Landing Page & 3D Diorama** | [bifrost-puce-one.vercel.app](https://bifrost-puce-one.vercel.app/) | Public |
| **Governance Sign-In Portal** | [bifrost-puce-one.vercel.app/login](https://bifrost-puce-one.vercel.app/login) | Public |
| **Bilingual Witness Form (`482916`)** | [bifrost-puce-one.vercel.app/attest/demo-n2-token](https://bifrost-puce-one.vercel.app/attest/demo-n2-token) | Public Token |
| **QR & SHA-256 Tamper Verifier** | [bifrost-puce-one.vercel.app/verify/CLM-009](https://bifrost-puce-one.vercel.app/verify/CLM-009) | Signed-In Roles |
| **YouTube Demo Walkthrough** | [youtube.com/watch?v=7hwWyZ2Epxk](https://www.youtube.com/watch?v=7hwWyZ2Epxk) | Public |

---

## Why BIFROST?

When floods or agricultural fires hit rural India, physical land papers, lease receipts, and crop records are often destroyed. Millions of actual cultivators are **verbal-lease tenants or sharecroppers** without formal `7/12` titles.

- **Satellites alone** show *what happened to a field* — not *who farmed it*.
- **Paper-only workflows** stall undocumented farmers for weeks or drop them completely.
- **BIFROST** bridges both gaps using **space-based Earth observation**, **bilingual local witnesses (`मराठी | English`)**, **fairness-first queues**, and **SHA-256 tamper-evident dossiers**.

---

## Key Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>1. Interactive 3D Terrain Diorama</h4>
      Daylight <code>Three.js</code> WebGL farmland slab featuring a curving river channel, upland ridge, orbiting Sentinel satellite scan beam, <code>Flood · SAR</code> / <code>Fire · FIRMS</code> switcher, <code>0–100%</code> timeline scrubber, and emerging 3D witness pins.
    </td>
    <td width="50%" valign="top">
      <h4>2. Before / After Satellite Split-Scan</h4>
      Coordinate-locked <code>React-Leaflet</code> comparator on <code>/</code> and in the Claim Workbench pairing natural Sentinel-2 NDVI canopy rows against monochrome C-band Sentinel-1 SAR floodwater or NASA FIRMS thermal burn scars — with zero fake zeros on cloudy dates.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>3. Fairness Queues &amp; Zero ML Scoring</h4>
      Separates the <strong>Review Queue</strong> (completeness descending) from the <strong>Field-Help Queue</strong> (longest wait descending) so low-paper tenants get outreach first. Uses 7 transparent, live-tunable deterministic rules — <strong>0 auto-rejections</strong>.
    </td>
    <td width="50%" valign="top">
      <h4>4. Ripple QR, PDF Dossier &amp; SHA-256 Audit</h4>
      Every screen QR code (<code>uqr</code>) animates with a ripple reveal and encodes real deep routes. Exports 1-page A4 draft PDFs (<code>jsPDF</code>) backed by a canonical sorted-key <strong>WebCrypto SHA-256</strong> hash chain with one-click tamper testing.
    </td>
  </tr>
</table>

---

## System Flow

```text
┌────────────────────────┐   ┌─────────────────────────┐   ┌──────────────────────────┐
│  Earth Observation     │   │  Guided Field Intake    │   │  Community Witnesses     │
│  • Sentinel-2 NDVI     │   │  • 4-Step Polygon Draw  │   │  • 2 Neighbours          │
│  • Sentinel-1 SAR      │ + │  • Area & Overlap Check │ + │  • 1 Village Official    │
│  • Bhuvan & NASA FIRMS │   │  • Consent Recorded     │   │  • Marathi / EN + 6-Digit│
└───────────┬────────────┘   └────────────┬────────────┘   └────────────┬─────────────┘
            └─────────────────────────────┼─────────────────────────────┘
                                          ▼
                   ┌──────────────────────────────────────────────┐
                   │  Deterministic Rule Engine (Zero Black-Box)  │
                   │  7 Weighted Rules  •  Honest Cloud Gaps      │
                   └──────────────────────┬───────────────────────┘
                                          ▼
          ┌───────────────────────────────┴───────────────────────────────┐
          ▼                                                               ▼
┌──────────────────────────┐                                ┌───────────────────────────┐
│  Review Queue            │                                │  Field-Help Queue         │
│  Ranked by Completeness  │                                │  Ranked by Longest Wait   │
└──────────┬───────────────┘                                └───────────────────────────┘
           ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│  Officer Decision (Mandatory Written Reason)  →  1-Page PDF + Ripple QR + SHA-256     │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Deterministic Scoring & Readiness Bands

Implemented transparently in [`src/lib/scoring.ts`](./src/lib/scoring.ts) (zero black-box ML):

| Signal | Default Weight | Scoring Multiplier |
| :--- | :---: | :--- |
| Claimant Identity | `10` | `present` → `1.0×` |
| Parcel Boundary | `15` | `partial` → `0.5×` |
| Tenure / Lease Record | `15` | `missing` → `0.0×` |
| Pre-Flood Crop Signal (NDVI) | `20` | `na` → excluded from denominator |
| Post-Event SAR / Damage | `20` | |
| Field Officer Attestation | `10` | Officers & Admins can tune weights live |
| Neighbour / Witness Attestation | `10` | |

- **`READY FOR OFFICER REVIEW`** — `score >= 75` and no blocking flags (`overlapping_parcel`, `contradicting_attestations`).
- **`NEEDS MORE EVIDENCE`** — `score >= 40` (or held by a blocking review flag).
- **`NEEDS FIELD HELP`** — `score < 40` (routed to volunteer outreach — **never outputs `"REJECTED"`**).

---

## Synthetic Pilot Benchmark

<sub>12-claim sample cohort in <code>src/data/syntheticSolapur.ts</code> (witness waiting time excluded from dossier assembly timing).</sub>

| Metric | Manual Paperwork Baseline | BIFROST Assisted Workflow |
| :--- | :--- | :--- |
| **Median Claim Preparation Time** | `14–21 days` (manual chase) | `~18 minutes` (guided assembly) |
| **Average Evidence Completeness** | `42%` (tenant files stalled) | `84%` benchmark *(live cohort shown in app)* |
| **Undocumented Tenant Handling** | Stalled or rejected | **`0%` Auto-Rejected** (Field-Help Queue) |
| **Post-Submission Auditability** | None (editable registers) | **`100%` SHA-256 Hash-Chained + QR** |

### Reference Demo Cases
- **`CLM-009` (Flagship Tenant Flood Claim):** Sina Kolegaon (`1.17 ha` Tur), `68.1%` SAR water on `2025-09-30`, 2 August optical dates honestly masked as `null` cloud gaps; rises from **`80%` → `85%`** when Neighbour #2 submits code **`482916`**.
- **`CLM-044` (Negative Control):** Uplai Ridge hilltop Jowar (`1.20 ha`), **`0.0%` SAR water** and flat NDVI (`0.60 → 0.59`).
- **`CLM-022` (Field-Help Priority):** Verbal-lease plot missing drawn boundary (`30%`), waiting `6 days`.
- **`CLM-040` (Blocking Overlap Flag):** `24%` geometric overlap held for joint review.

---

## Role-Based Access & Demo Credentials

Open [`/login`](https://bifrost-puce-one.vercel.app/login) and sign in with credentials below or 1-click **Quick Demo Role Access**:

| Role | Email | Password | Default Route & Scope |
| :--- | :--- | :--- | :--- |
| **District Admin** | `admin.solapur@bifrost.gov.in` | `admin123` | `/admin` · Benchmarks, 3-season NDVI cohorts, event registry, policy weights, read-only claims & verifier |
| **Authorised Officer** | `officer.mohol@bifrost.gov.in` | `officer123` | `/queues` · Review & Field-Help queues, Split-Scan Workbench, live weight sliders, PDF+QR sealing, formal decisions |
| **Farmer / Volunteer** | `farmer.kolegaon@bifrost.gov.in` | `farmer123` | `/farmer` · Plain-language status, 4-step parcel intake, `मराठी / EN` witness attestations |

**Unauthenticated Routes:** `/` (Overview), `/login`, and `/attest/:token` (direct single-use witness invites).  
**Signed-In Shared Route:** `/verify` and `/verify/:packetId`.

---

## Quick Walkthrough (5 Steps)

1. **Overview ([`/`](https://bifrost-puce-one.vercel.app/))** — Rotate the 3D `GeoTerrainDiorama`, toggle `Flood · SAR` / `Fire · FIRMS`, scrub the timeline, and drag the **Before / After Satellite Parcel Scan**.
2. **District Admin (`/admin`)** — Inspect **Manual Baseline vs. BIFROST** and switch 3-season regional cohorts (`Solapur MH Flood`, `Morigaon Assam Flood`, `Yavatmal Vidarbha Fire`).
3. **Officer Workbench (`/queues` → `CLM-009` or `CLM-014`)** — Slide the synced Leaflet Split-Scan, hover cloudy `null` August gaps on the NDVI chart, check `CLM-044` (`0.0%` upland control), and click **Generate Draft Claim Packet (PDF + QR)**.
4. **Bilingual Witness ([`/attest/demo-n2-token`](https://bifrost-puce-one.vercel.app/attest/demo-n2-token))** — Toggle `मराठी | English`, submit code **`482916`**, observe single-use lockout, and see `CLM-009` update live (`80%` → `85%`).
5. **QR & Tamper Verifier (`/verify/CLM-009`)** — Confirm zero personal farmer data is exposed, trigger **Test Tamper Detection (Mutate Row #2)** to see the chain break red, then **Restore Verified Ledger**.

---

## Local Setup & Installation

### Prerequisites
- **Node.js** `18+` (`20+` recommended)
- **npm** `9+`

### 1. Clone & Run

```bash
# Clone the repository
git clone https://github.com/Shravan5566/BIFROST.git
cd BIFROST

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### 2. Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot module replacement |
| `npm run build` | Type-check (`tsc -b`) and generate production bundle in `dist/` |
| `npm run preview` | Serve and inspect the production `dist/` build locally |
| `npm run lint` | Run Oxlint checks across `src/` |

### 3. Deploy to Vercel

1. Push this repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. [vercel.json](./vercel.json) pre-configures `buildCommand: "npm run build"`, `outputDirectory: "dist"`, `framework: "vite"`, and SPA fallback rewrites (`/(.*) → /index.html`) so deep links never 404.
4. No environment variables or backend setup required.

---

## Data Scope & Honest Limitations

- **Client-Side Prototype:** All state (`claims`, `invites`, `custom weights`, `decisions`, and `SHA-256 ledgers`) runs inside the browser and persists in `localStorage` (`bifrost_fh3_v1`, `bifrost_auth_v1`).
- **Synthetic Sample Data:** Claimant names, masked phone numbers, Gat numbers, and satellite metrics represent curated synthetic cohorts across India — zero Aadhaar IDs or real PII.
- **No Automated Payouts:** Sensor outputs carry explicit uncertainty callouts (cloud-masked optical passes, volunteer-drawn boundaries, canopy occlusion) and never replace an authorised officer's field verification.

---

<details>
<summary><strong>Project Structure (<code>src/</code>)</strong></summary>

```text
src/
├── main.tsx
├── App.tsx                                # Route protection, lazy-loaded pages & layout shell
├── index.css                              # Design tokens, fonts & SAR/Bhuvan tile filters
├── components/
│   ├── Layout.tsx                         # Role-scoped SlideTabs header, EN | मराठी toggle, legal strip
│   ├── ParcelMap.tsx                      # React-Leaflet multi-pane map + coordinate-locked Split-Scan
│   ├── SatelliteSplitScanCard.tsx         # Overview Flood (SAR) / Fire (FIRMS) comparator card
│   ├── NdviChart.tsx                      # 12-month Sentinel-2 NDVI chart with null cloud gaps
│   ├── ScoringPanel.tsx                   # Circular progress ring & live 7-rule weight sliders
│   ├── RegionalInsightsSection.tsx        # Baseline comparison & 3-season multi-region NDVI chart
│   ├── StatusBadge.tsx                    # Non-rejecting semantic readiness pills
│   └── ui/
│       ├── GeoTerrainDiorama.tsx          # Three.js interactive 3D terrain slab + satellite + pins
│       ├── beui-qr-code.tsx               # uqr canvas QR component with ripple arrival effect
│       ├── slide-tabs.tsx                 # Sliding pill navigation tabs
│       ├── BifrostLogo.tsx                # Institutional brand mark
│       ├── SpotlightCard.tsx              # Subtle pointer-reactive white surface card
│       ├── BlurText.tsx                   # Staggered hero heading reveal
│       ├── CountUp.tsx                    # Animated numeric KPI counter
│       └── TopographicBg.tsx              # Minimal hero contour backdrop
├── context/
│   └── AppContext.tsx                     # RBAC session auth, URL sync & WebCrypto ledger state
├── data/
│   └── syntheticSolapur.ts                # 12 synthetic claims, multi-region NDVI & pilot benchmarks
├── lib/
│   ├── satelliteRaster.ts                 # Offscreen Canvas NDVI / SAR shoreline / FIRMS generator
│   ├── scoring.ts                         # Deterministic 7-rule scoring engine
│   ├── ledger.ts                          # Canonical sorted-key JSON + WebCrypto SHA-256 chain
│   ├── pdfPacket.ts                       # jsPDF 1-page draft claim dossier with QR & hashes
│   └── utils.ts                           # Tailwind class merge helper (cn)
└── pages/
    ├── Overview.tsx                       # Public landing Hero, Pipeline & Split-Scan comparator
    ├── LoginPage.tsx                      # RBAC sign-in + Quick Demo Role Access
    ├── AdminDashboard.tsx                 # Benchmarks, multi-season chart, events & policy weights
    ├── Dashboard.tsx                      # Review, Field-Help & Overlap Officer Queues
    ├── ClaimWorkbench.tsx                 # Split-Scan map, NDVI, rules, witnesses, PDF & decision
    ├── FarmerPortal.tsx                   # Bilingual plain-language claim progress portal
    ├── VolunteerIntake.tsx                # 4-step parcel drawing, overlap check & QR invites
    ├── AttestPage.tsx                     # Mobile Marathi / English 6-digit witness form
    └── VerifyPage.tsx                     # Zero-PII QR & SHA-256 hash-chain tamper verifier
```

</details>

---

<div align="center">
  <sub>Built by <strong>Team BIFROST</strong> for <strong>INCURSION 2027 · Track 3 (FH-3)</strong></sub>
</div>

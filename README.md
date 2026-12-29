<p align="center">
  <img src="./public/bifrost-logo.png" alt="BIFROST" width="240" />
</p>

<p align="center">
  <strong>Nationwide Disaster Compensation Claim Reconstruction Using Geospatial Evidence</strong><br />
  <sub>INCURSION 2027 · Track 3 Final Hour (FH-3) · India Multi-Region Platform (Floods &amp; Agricultural Fires)</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0284C7?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-0F172A?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-059669?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-0284C7?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/SHA--256-WebCrypto-D97706?style=flat-square" alt="SHA-256 WebCrypto" />
</p>

---

> **Mandatory Legal & Scope Notice (Decision Support Only):**  
> BIFROST organizes geospatial and witness evidence into tamper-evident draft dossiers. It **never** proves legal ownership, approves or rejects compensation, or computes payout amounts. **The authorised officer decides.**

---

## Overview

When floods or agricultural fires destroy paper records across India—or when verbal-lease and sharecropper farmers lack formal documentation—standard relief workflows stall or leave them behind. **BIFROST** supports multi-region **Floods and Agricultural Fires** across Indian districts using **ESA Sentinel-1 SAR**, **Sentinel-2 NDVI**, **ISRO Bhuvan**, and **NASA FIRMS** together with **bilingual community witness attestations** (`मराठी | English`) inside a deterministic, **SHA-256 hash-chained** draft claim dossier with zero black-box ML.

The active sample dataset loaded in the operational workspace represents a synthetic district flood cohort (**Active Sample Event: Solapur Floods, MH — Sep 2025**), alongside selectable regional village baselines (**Assam Floodplain**, **Vidarbha Agricultural Fires**). All farmer names, masked phones, and Gat numbers are strictly synthetic with zero Aadhaar or real personal IDs.

---

## Quick Setup

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **npm** 9+

### Installation & Local Run

```bash
# 1. Clone the repository
git clone https://github.com/Shravan5566/BIFROST.git
cd BIFROST

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite dev server with HMR |
| `npm run build` | Runs TypeScript check (`tsc -b`) and builds production bundle to `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs Oxlint checks |

---

## Role-Based Access Control (RBAC) & Credentials

Navigate to **`/login`** (or click **Sign In to Governance Portal** on `/` / **Portal Sign In** in the header) to sign in manually or use **Quick Demo Role Access**:

| Role | Persona | Email | Password | Landing & Accessible Routes |
| :--- | :--- | :--- | :--- | :--- |
| **District Admin** | Dr. Vijay Deshmukh (District Disaster Admin, Solapur) | `admin.solapur@bifrost.gov.in` | `admin123` | `/admin`, `/queues`, `/claims/:id` (read-only decisions), `/farmer`, `/intake`, `/attest`, `/verify/:packetId` |
| **Authorised Officer** | Prakash Kulkarni (Circle Revenue Officer, Mohol) | `officer.mohol@bifrost.gov.in` | `officer123` | `/queues`, `/claims/:id` (can record formal decisions & seal PDFs), `/verify/:packetId` |
| **Farmer / Field Volunteer** | Suresh Patil / CSC Volunteer (Sina Kolegaon) | `farmer.kolegaon@bifrost.gov.in` | `farmer123` | `/farmer`, `/intake`, `/attest`, `/verify/:packetId` |

**Public Routes (No Login Required):** `/` (Overview), `/login`, `/verify`, `/verify/:packetId`, and `/attest/:token` (direct single-use witness invite links such as `/attest/demo-n2-token`).

Use **`Reset Demo`** in the top utility strip at any time to clear browser persistence (`bifrost_fh3_v1`) and replay from clean baseline state.

---

## 60-Second Judge Walkthrough

1. **Admin Baseline & Village Chart (`/login` → Sign In as District Admin → `/admin`):**
   - Review the **Manual Baseline vs. BIFROST Benchmark** (`42%` paper completeness vs. live cohort average, `14–21 days` manual chase vs. `~18 min` assembly) and the **Village-Wide Multi-Season Crop History Chart (2023–2025)** across selectable regional cohorts (`Solapur MH Flood`, `Morigaon Assam Flood`, `Yavatmal Vidarbha Agricultural Fire`).
2. **Officer `CLM-009` Split-Scan & PDF (`Switch Role` → Officer → `/queues` → Inspect `CLM-009`):**
   - Drag the **Before vs After Split-Scan** divider showing pre-flood NDVI vs. `Share of parcel showing water on pass of 2025-09-30: 68.1%`, review August cloud-masked `null` gaps, inspect `CLM-044` (`0.0%` hilltop control) or `CLM-022` in the **Field-Help Queue**, tune deterministic weights, record an Officer Decision (mandatory written reason), and download the **Draft Claim Packet (PDF + QR)**.
3. **Farmer Marathi Attestation (`/farmer` or `/attest/demo-n2-token` with code `482916`):**
   - Switch to **Farmer / Volunteer** (or open the bilingual `/attest/demo-n2-token` form directly), submit Neighbour #2's `मराठी | English` statement using code **`482916`**, watch `CLM-009` update live from **`80%` → `85%`**, and see single-use token lockout (`One-Time Link Already Used`).
4. **Public QR Tamper Test (`/verify/CLM-009`):**
   - Confirm **zero personal farmer data** is displayed (hashes & event metadata only). Click **Test Tamper Detection (Mutate Row #2)** to see the SHA-256 chain break red with exact hash mismatch, then click **Restore Verified Ledger** to verify recovery.

---

## Deterministic Scoring Rules

Every readiness score is computed transparently in `src/lib/scoring.ts` (zero ML):

| Evidence Item | Default Weight | Multiplier |
| :--- | :---: | :--- |
| Claimant Identity | `10` | `present = 1.0×` · `partial = 0.5×` |
| Parcel Boundary | `15` | `missing = 0.0×` · `na = excluded` |
| Tenure / Lease Record | `15` | |
| Pre-Flood Crop Signal (NDVI) | `20` | |
| Post-Flood SAR Water / Damage | `20` | |
| Field Officer Attestation | `10` | |
| Neighbour / Witness Attestation | `10` | |

- **Bands (never outputs `"REJECTED"`):**
  - `score >= 75` and unblocked → `READY FOR OFFICER REVIEW`
  - `score >= 40` (or held by `overlapping_parcel` / `contradicting_attestations`) → `NEEDS MORE EVIDENCE`
  - `score < 40` → `NEEDS FIELD HELP`

---

## Project Structure

```text
src/
├── components/
│   ├── ui/               # GlassCube, RevealText, BifrostLogo, SpotlightCard, CountUp, BlurText
│   ├── Layout.tsx        # Role-scoped nav, EN/मराठी switcher, Reset button, guardrail strip
│   ├── ParcelMap.tsx     # React-Leaflet satellite map + before/after split-scan slider
│   ├── NdviChart.tsx     # Interactive multi-season Sentinel-2 NDVI chart with null cloud gaps
│   ├── ScoringPanel.tsx  # Progress ring, 7-item evidence checklist, live rule weight sliders
│   ├── RegionalInsightsSection.tsx # Baseline benchmark & multi-region 3-season NDVI chart
│   └── StatusBadge.tsx   # Non-rejecting readiness band badges
├── context/
│   └── AppContext.tsx    # RBAC session (bifrost_auth_v1), claim persistence (bifrost_fh3_v1), URL sync
├── data/
│   └── syntheticSolapur.ts # 12 synthetic sample claims, multi-region 3-season NDVI, baseline benchmarks
├── lib/
│   ├── scoring.ts        # Deterministic FH-3 rule engine
│   ├── ledger.ts         # Canonical sorted-key JSON + WebCrypto SHA-256 hash chain
│   └── pdfPacket.ts      # jsPDF draft claim packet generator with embedded QR & hashes
└── pages/
    ├── Overview.tsx      # Public landing Hero (GlassCube & Evidence Convergence Pipeline)
    ├── LoginPage.tsx     # Governance portal sign-in + Quick Demo Role Access
    ├── AdminDashboard.tsx # District benchmark, 3-season NDVI chart, event registry, rule weights
    ├── Dashboard.tsx     # Officer triage queues + baseline & village multi-season analytics
    ├── ClaimWorkbench.tsx # Split-scan map, NDVI chart, scoring, witnesses, PDF+QR, officer decision
    ├── FarmerPortal.tsx  # Bilingual farmer/volunteer status & witness portal
    ├── VolunteerIntake.tsx # 4-step assisted parcel draw & single-use invite generator
    ├── AttestPage.tsx    # Responsive bilingual Marathi/English witness attestation form
    └── VerifyPage.tsx    # Public zero-PII QR & SHA-256 tamper verification
```

---

## Deploy to Vercel

1. Push the repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Settings are pre-configured via [vercel.json](./vercel.json) (`buildCommand: "npm run build"`, `outputDirectory: "dist"`, `framework: "vite"`, plus `"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]` for SPA deep routes).
4. Deploy with zero backend environment variables required.

---

<p align="center">
  <sub>Built for <strong>INCURSION 2027 · Track 3 FH-3</strong> · Synthetic demo data only</sub>
</p>

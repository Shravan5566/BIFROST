<p align="center">
  <img src="./public/bifrost-logo.png" alt="BIFROST" width="240" />
</p>

<p align="center">
  <strong>Disaster Compensation Claim Reconstruction Using Geospatial Evidence</strong><br />
  <sub>INCURSION 2027 · Track 3 Final Hour (FH-3) · Synthetic Sina River Flood Prototype</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0284C7?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-0F172A?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-059669?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-0284C7?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/SHA--256-WebCrypto-D97706?style=flat-square" alt="SHA-256 WebCrypto" />
</p>

---

> **Decision Support Only:** BIFROST organizes geospatial and witness evidence into tamper-evident draft dossiers. It never proves legal ownership, approves or rejects compensation, or computes payout amounts. The authorised officer decides.

---

## Overview

When disasters destroy paper records, tenant and undocumented farmers are often left out of relief workflows. **BIFROST** combines cloud-piercing **Sentinel-1 SAR** flood imagery, **Sentinel-2 NDVI** crop history, parcel geometry, and **village witness attestations** (Marathi / English) into a single deterministic, SHA-256 hash-chained claim packet — with zero black-box ML.

All datasets included in this repository are **100% synthetic** and contain no real personal data or government IDs.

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

> **Tip:** If Vite reports `vite:command-lock` (another dev server already running), open the printed `localhost` URL directly or run `npm run dev -- --bypass-lock`.

---

## How to Use

Click **`▶ Run Live Demo`** in the top navbar (or the bottom-right **`Demo Mode: Ready`** pill) to launch the guided 5-step walkthrough or auto-play simulation. You can also explore each view manually:

| Route | Purpose | Key Interactions |
| :--- | :--- | :--- |
| **Overview** | Problem context & architecture | Interactive WebGL 2 glass cube, national context metrics, clickable 4-step workflow, and Evidence Convergence Pipeline |
| **Officer Queues** | Fairness-first triage | Switch between **Review Queue** (by completeness), **Field-Help Queue** (by longest waiting time), and **Flagged / Overlap Alerts**; open a new Disaster Event |
| **Claim Workbench** | Evidence & geospatial review | Drag the **Before vs After Split-Scan** divider, re-run satellite analysis, inspect cloud-masked **NDVI** gaps, tune rule weights live, record officer decisions, and export a **Sealed Draft Packet (PDF + QR)** |
| **Field Intake** | Assisted farmer onboarding | 4-step flow: explicit consent → draw parcel on map (or auto-draw demo plot) with area & overlap checks → satellite scan → generate 6-digit single-use witness invites |
| **Mobile Attest** | Rural witness statements | High-contrast **मराठी / English** daylight UI; enter a 6-digit code (or auto-fill), submit observations, and verify single-use token lockout |
| **QR Verify** | Public integrity verification | Inspect the **SHA-256** hash chain with zero PII exposed; click **Simulate Insider DB Tamper (Mutate Row #2)** to test live breach detection, then restore the clean chain |

Top-bar utilities include **`A- / A / A+`** font scaling, live **`EN | मराठी`** language switching, and the **`Impact & Metrics`** benchmark modal.

---

## Deterministic Scoring Rules

Every readiness score is computed client-side from explicit weights (`src/lib/scoring.ts`):

| Evidence Item | Weight | States |
| :--- | :---: | :--- |
| Claimant Identity | `10` | `present` = `1.0×` · `partial` = `0.5×` |
| Parcel Boundary | `15` | `missing` = `0.0×` · `na` = excluded |
| Tenure / Lease Record | `15` | |
| Pre-Flood Crop Signal (NDVI) | `20` | |
| Post-Flood SAR Water / Damage | `20` | |
| Field Officer Attestation | `10` | |
| Neighbour / Witness Attestation | `10` | |

- **Bands (never includes "Rejected"):**
  - `>= 75%` and unblocked → `READY FOR OFFICER REVIEW`
  - `40% – 74%` (or held by `overlapping_parcel` / `contradicting_attestations`) → `NEEDS MORE EVIDENCE`
  - `< 40%` → `NEEDS FIELD HELP`

---

## Project Structure

```text
src/
├── components/
│   ├── ui/               # GlassCube, RevealText, BifrostLogo, SpotlightCard, CountUp, BlurText
│   ├── Layout.tsx        # GovTech shell, utility bar, guardrail banner, footer
│   ├── ParcelMap.tsx     # Leaflet map, split-scan divider, laser-sweep analysis
│   ├── NdviChart.tsx     # Recharts 12-month NDVI profile with cloud-masked gaps
│   ├── ScoringPanel.tsx  # Progress ring, evidence checklist, live weight tuner
│   ├── DemoDirector.tsx  # Guided 5-step & auto-play demo controller
│   └── MetricsModal.tsx  # Synthetic benchmark & control validation table
├── context/
│   └── AppContext.tsx    # Claims, weights, invites, language, font scale, SHA-256 ledgers
├── data/
│   └── syntheticSolapur.ts
├── lib/
│   ├── scoring.ts        # Deterministic FH-3 rule engine
│   ├── ledger.ts         # Canonical JSON + WebCrypto SHA-256 hash chain
│   └── pdfPacket.ts      # jsPDF sealed draft packet generator with embedded QR
└── pages/                # Overview, Dashboard, ClaimWorkbench, VolunteerIntake, AttestPage, VerifyPage
```

---

## Deploy to Vercel

1. Push the repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Settings are pre-configured via `vercel.json` (`Framework: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy** — no backend or environment variables are required.

---

<p align="center">
  <sub>Built for <strong>INCURSION 2027 · Track 3 FH-3</strong> · Synthetic data only</sub>
</p>

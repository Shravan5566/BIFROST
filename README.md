<p align="center">
  <img src="./public/bifrost-logo.png" alt="BIFROST" width="220" />
</p>

<h3 align="center">Disaster Compensation Claim Reconstruction Using Geospatial Evidence</h3>

<p align="center">
  <sub>INCURSION 2027 · Track 3 (FH-3) · Multi-Region India Decision Support (Floods &amp; Agricultural Fires)</sub>
</p>

<p align="center">
  <a href="https://bifrost-puce-one.vercel.app/">
    <img src="https://img.shields.io/badge/LIVE_DEMO-bifrost--puce--one.vercel.app-059669?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Deployment" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0284C7?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-0F172A?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-WebGL-059669?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Leaflet-Satellite-0284C7?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/SHA--256-WebCrypto-D97706?style=flat-square" alt="SHA-256 WebCrypto" />
</p>

<br />

> **Decision Support Only:** BIFROST organizes satellite observations and witness attestations into tamper-evident draft dossiers. It **never** proves legal ownership, approves or rejects relief claims, or computes payout amounts. **The authorised officer decides.**

---

## Live Deployment

| Entry Point | Direct URL | Access |
| :--- | :--- | :--- |
| **Landing & 3D Diorama** | [bifrost-puce-one.vercel.app](https://bifrost-puce-one.vercel.app/) | Public |
| **Role Sign-In Portal** | [bifrost-puce-one.vercel.app/login](https://bifrost-puce-one.vercel.app/login) | Public |
| **Bilingual Witness Invite (`482916`)** | [bifrost-puce-one.vercel.app/attest/demo-n2-token](https://bifrost-puce-one.vercel.app/attest/demo-n2-token) | Public Token |
| **QR & SHA-256 Verifier** | [bifrost-puce-one.vercel.app/verify/CLM-009](https://bifrost-puce-one.vercel.app/verify/CLM-009) | Signed-In Roles |

---

## What's New & Core Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>1. Interactive 3D Terrain Diorama</h4>
      Daylight <code>Three.js</code> farmland slab with sculpted river channel, upland ridge, orbiting Sentinel satellite scanning cone, <code>Flood · SAR</code> / <code>Fire · FIRMS</code> switcher, timeline scrubber (<code>0–100%</code>), and 3D witness pins.
    </td>
    <td width="50%" valign="top">
      <h4>2. Before / After Satellite Split-Scan</h4>
      Draggable split comparator on <code>/</code> and inside the Officer Workbench comparing natural Sentinel-2 optical NDVI canopy against monochrome C-band Sentinel-1 SAR floodwater or NASA FIRMS burn scars.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>3. Ripple QR Codes &amp; Sealed PDF</h4>
      Live canvas QR codes (<code>uqr</code>) arrive with a ripple transition and encode direct routes (<code>/verify/:id</code>, <code>/attest/:code</code>), paired with 1-page <code>jsPDF</code> dossier export.
    </td>
    <td width="50%" valign="top">
      <h4>4. Fairness Queues &amp; SHA-256 Audit</h4>
      Dual triage (<code>Review Queue</code> + <code>Field-Help Queue</code>), transparent live rule-weight sliders (zero ML), bilingual <code>मराठी | English</code> witness forms, and interactive row-tamper testing.
    </td>
  </tr>
</table>

---

## Demo Roles & Credentials

Open [`/login`](https://bifrost-puce-one.vercel.app/login) and use either credentials below or **Quick Demo Role Access**:

| Role | Email | Password | Workspace Scope |
| :--- | :--- | :--- | :--- |
| **District Admin** | `admin.solapur@bifrost.gov.in` | `admin123` | `/admin` · Pilot benchmarks, 3-season NDVI insights, read-only queues & verifier |
| **Authorised Officer** | `officer.mohol@bifrost.gov.in` | `officer123` | `/queues` · Split-Scan Workbench, rule weights, PDF+QR sealing, formal decisions |
| **Farmer / Volunteer** | `farmer.kolegaon@bifrost.gov.in` | `farmer123` | `/farmer` · Plain-language status, 4-step parcel intake, `मराठी / EN` attestations |

<sub>Synthetic sample cohorts only (`Solapur MH Flood`, `Morigaon Assam Flood`, `Yavatmal Vidarbha Fire`), persisted cleanly in browser <code>localStorage</code>. Zero real Aadhaar or PII.</sub>

---

## Walkthrough Order

1. **Overview ([`/`](https://bifrost-puce-one.vercel.app/))** — Drag to rotate the 3D `GeoTerrainDiorama`, toggle `Flood · SAR` / `Fire · FIRMS`, and slide the **Before / After Satellite Parcel Scan** below the pipeline.
2. **District Admin (`/admin`)** — Compare **Manual Baseline vs. BIFROST** (`42%` paper completeness vs. live cohort score) and inspect 3-season regional NDVI baselines.
3. **Officer Workbench (`/queues` → `CLM-009`)** — Drag the synced Leaflet **Before / After Split-Scan** (`68.1%` SAR water on `2025-09-30`), check August cloud-masked `null` gaps, adjust rule sliders, and export the **Draft Claim Packet (PDF + QR)**.
4. **Bilingual Attestation ([`/attest/demo-n2-token`](https://bifrost-puce-one.vercel.app/attest/demo-n2-token))** — Submit Neighbour #2's `मराठी | English` statement with code **`482916`** to lift `CLM-009` live (`80%` → `85%`).
5. **Integrity Verifier (`/verify/CLM-009`)** — Trigger **Mutate Row #2** to watch the SHA-256 chain fracture red, then **Restore Verified Ledger**.

---

## Local Setup

Requires **Node.js 18+** and **npm 9+**.

```powershell
git clone https://github.com/Shravan5566/BIFROST.git
cd BIFROST
npm install
npm run dev
```

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start Vite dev server at `http://localhost:5173` |
| `npm run build` | Type-check (`tsc -b`) and build `dist/` |
| `npm run preview` | Preview the production `dist/` bundle |
| `npm run lint` | Run Oxlint checks across `src/` |

---

<details>
<summary><strong>Project Architecture &amp; File Tree</strong></summary>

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

Deployed on Vercel with SPA fallback rewrites pre-configured in [vercel.json](./vercel.json).

</details>

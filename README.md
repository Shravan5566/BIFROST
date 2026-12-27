<p align="center">
  <img src="./public/bifrost-logo.png" alt="BIFROST" width="220" />
</p>

<h1 align="center">BIFROST — FH-3 Disaster Compensation Claim Reconstruction</h1>

<p align="center">
  <sub>Decision-support geospatial &amp; witness evidence workbench built for <strong>INCURSION 2027 · Track 3 (FH-3)</strong></sub>
</p>

---

> **Mandatory Scope & Legal Disclaimer (Decision Support Only):**
> BIFROST organizes geospatial and witness evidence into tamper-evident draft claim packets. It **never** proves legal ownership, approves or rejects disaster relief, or computes payable compensation amounts. **The authorised officer always decides.**

---

## Architecture & Real Data Sources

| Layer | Technology & Purpose |
| :--- | :--- |
| **Frontend** | React + TypeScript + Vite + Tailwind CSS, interactive **Leaflet** parcel mapping, **Recharts** Sentinel-2 NDVI time-series, and `qrcode.react` verification |
| **Backend API** | Python **FastAPI** (`api/main.py`) with deterministic rule scoring (`api/scoring.py`) and zero black-box ML |
| **Database & Storage** | **Supabase PostgreSQL + PostGIS** (`db/schema.sql`) for polygon overlap checks (`>10%`) and private **Supabase Storage** (`claim-packets`) |
| **Satellite Pipeline** | Keyless **Microsoft Planetary Computer STAC API** (`api/satellite.py`) pulling real **ESA Sentinel-2 L2A** (cloud-masked via 20m `SCL`) and **ESA Sentinel-1 RTC** VV backscatter |
| **PDF & Integrity** | **ReportLab** 1-page A4 PDF packet with embedded QR (`api/packet.py`), append-only **SHA-256** hash chain (`api/ledger.py`), and daily GitHub public hash anchor (`.github/workflows/anchor.yml` → `anchors.txt`) |

---

## Honest Limitations

- **Synthetic Demo Dataset:** All 6 Solapur Sina River flood claims (Sep 13–28, 2025) use synthetic personas and masked contact fields. No Aadhaar, real farmer PII, or live revenue land records are connected.
- **Sensor & Boundary Caveats:** Optical Sentinel-2 dates obscured by monsoon clouds are reported honestly as `null` gaps (never `0` NDVI). Sentinel-1 SAR can miss standing water beneath tall/dense canopy, and small parcels (`< 0.2 ha`) have reduced 10m pixel reliability.
- **Free-Tier Deployment:** Render's 512 MB free tier spins down after inactivity (~20–50s cold start) and runs Planetary Computer COG reads sequentially on demand.

---

## Local Run & Test (5-Step Quickstart)

### 1. Configure Environment Variables
```powershell
Copy-Item .env.example .env
# Edit .env with your SUPABASE_URL, SUPABASE_SECRET_KEY (service_role), and FRONTEND_URL=http://localhost:5173
```
Create `.env.local` with `VITE_API_URL=http://127.0.0.1:8000`, paste `db/schema.sql` once into the Supabase SQL Editor, and create a **private** Storage bucket named `claim-packets`.

### 2. Run Unit Tests
```powershell
.venv\Scripts\python.exe -m pytest -v
```

### 3. Seed Synthetic Solapur Claims (with Live Satellite Evidence)
```powershell
.venv\Scripts\python.exe -m db.seed_synthetic
```

### 4. Start the FastAPI Backend
```powershell
.venv\Scripts\python.exe -m uvicorn api.main:app --reload --port 8000
```

### 5. Start the React + Vite Frontend
```powershell
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Deployment Files

- **Render (FastAPI):** [render.yaml](render.yaml) — Python 3.12.7 binary wheels, `healthCheckPath: /health`.
- **Vercel (React/Vite):** [vercel.json](vercel.json) — SPA rewrite rules so scanned QR links (`/verify/:packetId`, `/attest/:token`, `/claims/:id`) load directly.
- **Daily Public Ledger Anchor:** [.github/workflows/anchor.yml](.github/workflows/anchor.yml) — fetches `/ledger/head` nightly and appends the UTC date + SHA-256 hash to [anchors.txt](anchors.txt) (requires `API_URL` repository secret).

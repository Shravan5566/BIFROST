import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Radar,
  Satellite,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { MapContainer, Polygon, CircleMarker, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { QRCodeSVG } from 'qrcode.react';
import { useApp, type WitnessInvite } from '../context/AppContext';
import type { SyntheticClaim } from '../data/syntheticSolapur';
import { SpotlightCard } from '../components/ui/SpotlightCard';

type TenureChoice = 'Owner' | 'Tenant (Verbal Lease)' | 'Sharecropper';

function computeAreaHectares(pts: [number, number][]): number {
  if (pts.length < 3) return 0;
  // Spherical shoelace approximation at ~17.85°N (1 deg lat ≈ 110.68 km, 1 deg lng ≈ 105.9 km)
  const latFactor = 110680;
  const lngFactor = 105900;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [lat1, lng1] = pts[i];
    const [lat2, lng2] = pts[(i + 1) % pts.length];
    const x1 = lng1 * lngFactor;
    const y1 = lat1 * latFactor;
    const x2 = lng2 * lngFactor;
    const y2 = lat2 * latFactor;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2 / 10000;
}

function getBoundingBox(pts: [number, number][]) {
  const lats = pts.map((p) => p[0]);
  const lngs = pts.map((p) => p[1]);
  return {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLng: Math.min(...lngs),
    maxLng: Math.max(...lngs),
  };
}

function computeOverlapPct(
  newPts: [number, number][],
  existingClaims: SyntheticClaim[]
): { maxPct: number; overlappingClaimId: string | null } {
  if (newPts.length < 3) return { maxPct: 0, overlappingClaimId: null };
  const a = getBoundingBox(newPts);
  const areaA = Math.max(1e-12, (a.maxLat - a.minLat) * (a.maxLng - a.minLng));

  let maxPct = 0;
  let overlappingClaimId: string | null = null;

  for (const c of existingClaims) {
    if (c.polygon.length < 3) continue;
    const b = getBoundingBox(c.polygon);
    const interLat = Math.max(0, Math.min(a.maxLat, b.maxLat) - Math.max(a.minLat, b.minLat));
    const interLng = Math.max(0, Math.min(a.maxLng, b.maxLng) - Math.max(a.minLng, b.minLng));
    const interArea = interLat * interLng;
    const pct = Math.round((interArea / areaA) * 100);
    if (pct > maxPct) {
      maxPct = pct;
      overlappingClaimId = c.id;
    }
  }
  return { maxPct, overlappingClaimId };
}

function ClickToDrawHandler({ onAddPoint }: { onAddPoint: (pt: [number, number]) => void }) {
  useMapEvents({
    click(e) {
      onAddPoint([Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))]);
    },
  });
  return null;
}

const STEP_LABELS = [
  '1. Consent & Farmer',
  '2. Map Parcel',
  '3. Satellite Scan',
  '4. Witness Invites',
];

export function VolunteerIntake() {
  const { claims, addFieldClaim, registerInvites, setActiveInviteCode, setActiveRoute } = useApp();

  const [step, setStep] = useState<number>(1);

  // Step 1 state
  const [farmerName, setFarmerName] = useState('Farmer M (Synthetic)');
  const [village, setVillage] = useState('Vairagwadi (Synthetic)');
  const [crop, setCrop] = useState('Soybean');
  const [tenure, setTenure] = useState<TenureChoice>('Tenant (Verbal Lease)');
  const [assistedEntry, setAssistedEntry] = useState(true);
  const [consentChecked, setConsentChecked] = useState(false);

  // Step 2 state
  const [points, setPoints] = useState<[number, number][]>([]);

  // Step 3 state
  const [scanStage, setScanStage] = useState<number>(0);
  const [scanDone, setScanDone] = useState<boolean>(false);
  const [createdClaimId, setCreatedClaimId] = useState<string>('');

  // Step 4 state
  const [generatedInvites, setGeneratedInvites] = useState<WitnessInvite[]>([]);

  const areaHa = useMemo(() => computeAreaHectares(points), [points]);
  const overlapInfo = useMemo(() => computeOverlapPct(points, claims), [points, claims]);

  const handleAutoDrawDemo = () => {
    setPoints([
      [17.8508, 75.4235],
      [17.8509, 75.4246],
      [17.8499, 75.4247],
      [17.8498, 75.4236],
    ]);
  };

  const handleStartSatelliteScan = async () => {
    setStep(3);
    setScanStage(1);
    setScanDone(false);

    setTimeout(() => setScanStage(2), 550);
    setTimeout(() => setScanStage(3), 1100);
    setTimeout(async () => {
      setScanStage(4);
      setScanDone(true);

      const newId = `CLM-${Math.floor(100 + Math.random() * 899)}`;
      const box = getBoundingBox(points);
      const centroid: [number, number] = [
        (box.minLat + box.maxLat) / 2,
        (box.minLng + box.maxLng) / 2,
      ];
      const mappedTenure: SyntheticClaim['tenureType'] =
        tenure === 'Owner'
          ? 'Registered 7/12'
          : tenure === 'Sharecropper'
          ? 'Shared Cultivation'
          : 'Verbal Lease';

      const newClaim: SyntheticClaim = {
        id: newId,
        claimantLabel: farmerName,
        maskedPhone: assistedEntry ? 'Assisted (No Phone)' : '+91 98XXX XX771',
        village,
        taluka: 'Madha',
        district: 'Solapur',
        crop,
        tenureType: mappedTenure,
        areaHectares: Number(areaHa.toFixed(2)),
        waitingDays: 0,
        centroid,
        polygon: points,
        overlapPct: overlapInfo.maxPct > 10 ? overlapInfo.maxPct : undefined,
        sarWaterSharePct: 76,
        sarPasses: [
          { date: '2025-09-14', waterSharePct: 42, backscatterDb: -16.1, passId: 'S1A-IW-0914' },
          { date: '2025-09-24', waterSharePct: 76, backscatterDb: -18.8, passId: 'S1A-IW-0924' },
        ],
        ndviSeries: [
          { date: '2025-07-18', ndvi: 0.57, cloudMasked: false },
          { date: '2025-08-05', ndvi: null, cloudMasked: true },
          { date: '2025-08-21', ndvi: 0.68, cloudMasked: false },
          { date: '2025-09-06', ndvi: 0.71, cloudMasked: false },
          { date: '2025-09-24', ndvi: 0.21, cloudMasked: false },
          { date: '2025-10-08', ndvi: 0.24, cloudMasked: false },
        ],
        evidence: {
          claimant: 'present',
          parcel: 'present',
          tenure: tenure === 'Owner' ? 'present' : 'missing',
          pre_crop: 'present',
          post_damage: 'present',
          officer_attest: 'missing',
          neighbour_attest: 'missing',
        },
        blockingFlags: overlapInfo.maxPct > 10 ? ['overlapping_parcel'] : [],
        attestations: [],
        fieldSummary: `Volunteer assisted intake (${mappedTenure}, ${areaHa.toFixed(2)} ha ${crop}).`,
      };

      await addFieldClaim(newClaim);
      setCreatedClaimId(newId);

      const expires = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
      const mkCode = () => String(Math.floor(100000 + Math.random() * 899999));
      const newInvites: WitnessInvite[] = [
        {
          id: `INV-${newId}-N1`,
          claimId: newId,
          role: 'neighbour',
          label: 'Neighbour Witness #1',
          code: mkCode(),
          expiresAt: expires,
          consumed: false,
          claimantLabel: farmerName,
          volunteerName: 'Village Volunteer V. (Synthetic)',
        },
        {
          id: `INV-${newId}-N2`,
          claimId: newId,
          role: 'neighbour',
          label: 'Neighbour Witness #2',
          code: mkCode(),
          expiresAt: expires,
          consumed: false,
          claimantLabel: farmerName,
          volunteerName: 'Village Volunteer V. (Synthetic)',
        },
        {
          id: `INV-${newId}-OFF`,
          claimId: newId,
          role: 'officer',
          label: 'Village Official Attester',
          code: mkCode(),
          expiresAt: expires,
          consumed: false,
          claimantLabel: farmerName,
          volunteerName: 'Village Volunteer V. (Synthetic)',
        },
      ];
      registerInvites(newInvites);
      setGeneratedInvites(newInvites);
    }, 1700);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Village Volunteer Guided Intake
        </h1>
        <p className="text-xs text-[#475569]">
          4-step assisted onboarding for verbal-lease &amp; phone-less farmers along the Sina River.
        </p>
      </div>

      {/* 4-Step Animated Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEP_LABELS.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div
              key={label}
              className={`relative rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                active
                  ? 'border-[#0284C7] bg-sky-50/60 text-[#0F172A]'
                  : done
                  ? 'border-emerald-200 bg-emerald-50/50 text-[#059669]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>{label}</span>
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />}
              </div>
            </div>
          );
        })}
      </div>

      {/* STEP 1: Consent & Farmer */}
      {step === 1 && (
        <SpotlightCard className="p-6 space-y-5">
          <h2 className="font-display font-bold text-base text-[#0F172A]">
            Step 1: Farmer Details &amp; Explicit Consent
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Synthetic Farmer Name
              </label>
              <input
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Village</label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Kharif Crop</label>
              <input
                type="text"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#0F172A]">Tenure Relationship</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(['Owner', 'Tenant (Verbal Lease)', 'Sharecropper'] as TenureChoice[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTenure(t)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold text-left transition-colors ${
                    tenure === t
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={assistedEntry}
                onChange={(e) => setAssistedEntry(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Assisted Entry (No Phone)</span>
            </label>
            <span className="text-[11px] text-[#475569]">
              Routes witness invites via printed/QR 6-digit codes.
            </span>
          </div>

          <label className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 text-xs text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 rounded border-amber-400"
            />
            <span>
              <strong>Explicit Consent (Mandatory):</strong> Farmer confirms synthetic/demo parcel
              mapping and understands BIFROST organizes evidence only (it does not prove legal title
              or approve payouts).
            </span>
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!consentChecked || !farmerName.trim()}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Continue to Map Parcel</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </SpotlightCard>
      )}

      {/* STEP 2: Map Parcel */}
      {step === 2 && (
        <SpotlightCard className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Step 2: Click 4+ Points to Draw Farm Parcel (Solapur)
              </h2>
              <p className="text-xs text-[#475569]">
                Click corners on the map or use the 1-click demo helper.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoDrawDemo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0284C7] hover:bg-sky-100"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-Draw Demo Parcel near Sina River</span>
              </button>
              <button
                type="button"
                onClick={() => setPoints([])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs text-[#475569] hover:bg-[#F8FAFC]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="h-[320px] w-full rounded-xl overflow-hidden border border-[#E2E8F0] relative z-0">
            <MapContainer
              center={[17.8515, 75.4225]}
              zoom={15}
              scrollWheelZoom={false}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution="Tiles &copy; Esri"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
              <ClickToDrawHandler onAddPoint={(pt) => setPoints((prev) => [...prev, pt])} />

              {claims.map((c) => (
                <Polygon
                  key={c.id}
                  positions={c.polygon}
                  pathOptions={{ color: '#94A3B8', weight: 1.5, fillOpacity: 0.15 }}
                />
              ))}

              {points.map((pt, i) => (
                <CircleMarker
                  key={`${pt[0]}-${pt[1]}-${i}`}
                  center={pt}
                  radius={5}
                  pathOptions={{ color: '#059669', fillColor: '#FFFFFF', fillOpacity: 1, weight: 2 }}
                />
              ))}

              {points.length >= 3 && (
                <Polygon
                  positions={points}
                  pathOptions={{
                    color: '#059669',
                    weight: 3,
                    fillColor: '#059669',
                    fillOpacity: 0.3,
                  }}
                />
              )}
            </MapContainer>
          </div>

          {/* Live Area & Overlap Readout */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="font-mono text-[10px] text-[#475569]">POINTS CAPTURED</div>
              <div className="font-mono font-bold text-base text-[#0F172A]">
                {points.length} / 4+
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="font-mono text-[10px] text-[#475569]">COMPUTED AREA</div>
              <div className="font-mono font-bold text-base text-[#0F172A]">
                {areaHa.toFixed(2)} ha
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="font-mono text-[10px] text-[#475569]">OVERLAP CHECK</div>
              <div className="font-mono font-bold text-base text-[#0F172A]">
                {overlapInfo.maxPct}%
              </div>
            </div>
          </div>

          {points.length >= 3 && areaHa < 0.2 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#D97706] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                <strong>&lt; 0.2 ha Low 10m pixel reliability:</strong> Small parcel edges may have
                mixed Sentinel-2/1 pixels.
              </span>
            </div>
          )}

          {overlapInfo.maxPct > 10 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#D97706] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                <strong>Overlap Warning ({overlapInfo.maxPct}%):</strong> Overlaps existing claim{' '}
                {overlapInfo.overlappingClaimId}. Will carry a blocking flag until reconciled.
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#475569]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={points.length < 4}
              onClick={handleStartSatelliteScan}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
            >
              <MapPin className="w-4 h-4" />
              <span>Run Satellite Scan</span>
            </button>
          </div>
        </SpotlightCard>
      )}

      {/* STEP 3: Satellite Scan */}
      {step === 3 && (
        <SpotlightCard className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7]">
              <Radar className={`w-5 h-5 ${!scanDone ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Step 3: Sentinel-2 + Sentinel-1 Acquisition
              </h2>
              <p className="text-xs text-[#475569]">
                Attaching pre-flood NDVI &amp; post-flood SAR water share to {farmerName}.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {[
              { id: 1, label: 'Cloud Score+ Mask (Sentinel-2 L2A)' },
              { id: 2, label: 'Pre-Flood Median NDVI (0.71 Healthy Canopy)' },
              { id: 3, label: 'Sentinel-1 VV -18.8 dB Flood Pass (76% Water Share)' },
              { id: 4, label: 'SHA-256 Genesis Ledger Initialized' },
            ].map((item) => {
              const completed = scanStage >= item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: completed ? 1 : 0.4 }}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    completed
                      ? 'border-emerald-200 bg-emerald-50/50 text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                  }`}
                >
                  <span className="font-medium flex items-center gap-2">
                    <Satellite className="w-3.5 h-3.5 text-[#0284C7]" />
                    {item.label}
                  </span>
                  {completed && <CheckCircle2 className="w-4 h-4 text-[#059669]" />}
                </motion.div>
              );
            })}
          </div>

          {scanDone && (
            <div className="flex items-center justify-between pt-2">
              <span className="font-mono text-xs text-[#059669] font-semibold">
                Created {createdClaimId} ({areaHa.toFixed(2)} ha)
              </span>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
              >
                <span>Generate Witness Invites</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </SpotlightCard>
      )}

      {/* STEP 4: Witness Invites */}
      {step === 4 && (
        <SpotlightCard className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0284C7]" />
                Step 4: Single-Use Witness Invites ({createdClaimId})
              </h2>
              <p className="text-xs text-[#475569]">
                Separation of duties enforced: claimant cannot attest; volunteer cannot be the
                official attester.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 font-mono text-[11px] font-semibold text-[#D97706]">
              <Clock className="w-3.5 h-3.5" />
              Expires in 72h 00m
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {generatedInvites.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col items-center text-center space-y-2.5"
              >
                <div className="font-display font-bold text-xs text-[#0F172A]">{inv.label}</div>
                <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <QRCodeSVG value={`BIFROST-ATTEST:${inv.claimId}:${inv.code}`} size={92} />
                </div>
                <div className="font-mono text-base font-extrabold tracking-widest text-[#0284C7]">
                  {inv.code}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveInviteCode(inv.code);
                    setActiveRoute('attest');
                  }}
                  className="w-full py-2 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800"
                >
                  Test Invite in Mobile Attest →
                </button>
              </div>
            ))}
          </div>
        </SpotlightCard>
      )}
    </div>
  );
}

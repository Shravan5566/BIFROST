import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Radar,
  Trash2,
  Users,
} from 'lucide-react';
import { CircleMarker, MapContainer, Polygon, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { QRCodeSVG } from 'qrcode.react';
import {
  analyseClaim,
  createClaim,
  createInvites,
  getEvents,
  saveParcel,
  type ClaimBundle,
  type EventRow,
  type GeneratedInvite,
  type TenureType,
} from '../lib/api';
import { useApp } from '../context/AppContext';

function MapClickDrawer({ onAddPoint }: { onAddPoint: (latlng: [number, number]) => void }) {
  useMapEvents({
    click(e) {
      onAddPoint([Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))]);
    },
  });
  return null;
}

export function NewClaimIntake() {
  const { openAttest, openClaim } = useApp();

  const [step, setStep] = useState<number>(1);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventId, setEventId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Step 1: Claimant
  const [nameSynthetic, setNameSynthetic] = useState('Farmer G (Synthetic)');
  const [phoneMasked, setPhoneMasked] = useState('+91 98XXX XX701');
  const [tenureType, setTenureType] = useState<TenureType>('tenant');
  const [assistedEntry, setAssistedEntry] = useState<boolean>(true);
  const [consentRecorded, setConsentRecorded] = useState<boolean>(false);
  const [creatingClaim, setCreatingClaim] = useState<boolean>(false);

  // Created Claim Bundle
  const [bundle, setBundle] = useState<ClaimBundle | null>(null);

  // Step 2: Parcel points [lat, lng]
  const [points, setPoints] = useState<[number, number][]>([]);
  const [savingParcel, setSavingParcel] = useState<boolean>(false);

  // Step 3: Satellite
  const [analysing, setAnalysing] = useState<boolean>(false);

  // Step 4: Invites
  const [invites, setInvites] = useState<GeneratedInvite[]>([]);
  const [generatingInvites, setGeneratingInvites] = useState<boolean>(false);

  useEffect(() => {
    getEvents()
      .then((list) => {
        setEvents(list);
        if (list.length > 0) setEventId(list[0].id);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load events.')
      );
  }, []);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) {
      setError('No active event found.');
      return;
    }
    setCreatingClaim(true);
    setError(null);
    try {
      const created = await createClaim({
        event_id: eventId,
        name_synthetic: nameSynthetic.trim(),
        phone_masked: assistedEntry ? 'Assisted (No Phone)' : phoneMasked.trim(),
        tenure_type: tenureType,
        assisted_entry: assistedEntry,
        consent_recorded: consentRecorded,
      });
      setBundle(created);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create claim.');
    } finally {
      setCreatingClaim(false);
    }
  };

  const handleUseSamplePlot = () => {
    setPoints([
      [18.2155, 75.4775],
      [18.2155, 75.4787],
      [18.2145, 75.4787],
      [18.2145, 75.4775],
    ]);
  };

  const handleSaveParcel = async () => {
    if (!bundle || points.length < 3) return;
    setSavingParcel(true);
    setError(null);
    try {
      const ring = [...points.map(([lat, lng]) => [lng, lat]), [points[0][1], points[0][0]]];
      const geojson = {
        type: 'Polygon',
        coordinates: [ring],
      };
      const updated = await saveParcel(bundle.claim.id, geojson, 'drawn');
      setBundle(updated);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save parcel.');
    } finally {
      setSavingParcel(false);
    }
  };

  const handleRunSatellite = async () => {
    if (!bundle) return;
    setAnalysing(true);
    setError(null);
    try {
      const updated = await analyseClaim(bundle.claim.id);
      setBundle(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Satellite analysis failed.');
    } finally {
      setAnalysing(false);
    }
  };

  const handleGenerateInvites = async () => {
    if (!bundle) return;
    setGeneratingInvites(true);
    setError(null);
    try {
      const res = await createInvites(bundle.claim.id);
      setInvites(res.invites);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invites.');
    } finally {
      setGeneratingInvites(false);
    }
  };

  const overlapFlag = bundle?.claim.flags?.find((f) => f.code === 'overlapping_parcel');
  const satEv = bundle?.evidence.find((e) => e.kind === 'satellite_bundle')?.value as
    | { summary?: { pre_flood_ndvi_median?: number | null; post_flood_ndvi_median?: number | null; sar_label?: string } }
    | undefined;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          New Claim — Volunteer Field Intake
        </h1>
        <p className="text-xs text-[#475569]">
          4-step assisted intake persisted directly to Supabase + PostGIS + SHA-256 ledger.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
        {[
          '1. Claimant & Consent',
          '2. Map Parcel',
          '3. Satellite Analysis',
          '4. Witness Invites',
        ].map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div
              key={label}
              className={`rounded-lg border px-3 py-2 ${
                active
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : done
                  ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
              }`}
            >
              {label}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
          {error}
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && (
        <form
          onSubmit={handleStep1Submit}
          className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Disaster Event</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.start_date} – {ev.end_date})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#0F172A] mb-1">
                Synthetic Claimant Name
              </label>
              <input
                type="text"
                required
                value={nameSynthetic}
                onChange={(e) => setNameSynthetic(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0F172A] mb-1">Masked Phone</label>
              <input
                type="text"
                value={phoneMasked}
                disabled={assistedEntry}
                onChange={(e) => setPhoneMasked(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] disabled:bg-[#F8FAFC]"
              />
            </div>
          </div>

          <div>
            <span className="block font-semibold text-[#0F172A] mb-1.5">Tenure Type</span>
            <div className="grid grid-cols-3 gap-2">
              {(['owner', 'tenant', 'sharecropper'] as TenureType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTenureType(t)}
                  className={`py-2 rounded-lg border capitalize font-semibold ${
                    tenureType === t
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={assistedEntry}
              onChange={(e) => setAssistedEntry(e.target.checked)}
            />
            <span>Assisted Entry (No Phone)</span>
          </label>

          <label className="flex items-start gap-2.5 p-3 rounded-lg border border-amber-200 bg-amber-50/50 cursor-pointer">
            <input
              type="checkbox"
              checked={consentRecorded}
              onChange={(e) => setConsentRecorded(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong>Mandatory Explicit Consent:</strong> Farmer consents to synthetic/field
              evidence collection and understands BIFROST does not decide ownership or payouts.
            </span>
          </label>

          <button
            type="submit"
            disabled={!consentRecorded || creatingClaim}
            className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white font-semibold hover:bg-slate-800 disabled:opacity-40"
          >
            {creatingClaim ? 'Creating Claim...' : 'Create Claim & Continue to Map →'}
          </button>
        </form>
      )}

      {/* STEP 2 */}
      {step === 2 && bundle && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Step 2: Draw Parcel for {bundle.claim.claim_code}
              </h2>
              <p className="text-[#475569]">
                Click 3+ corners on the Sina Kolegaon map (18.215, 75.478) or use the sample plot.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUseSamplePlot}
                className="px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 font-semibold text-[#0284C7]"
              >
                Use Sample Sina Floodplain Plot
              </button>
              <button
                type="button"
                onClick={() => setPoints([])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[#475569]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div className="h-[340px] w-full rounded-lg overflow-hidden border border-[#E2E8F0] relative z-0">
            <MapContainer
              center={[18.215, 75.478]}
              zoom={15}
              scrollWheelZoom={false}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                attribution="Tiles &copy; Esri"
              />
              <MapClickDrawer onAddPoint={(pt) => setPoints((prev) => [...prev, pt])} />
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
                  pathOptions={{ color: '#059669', weight: 3, fillColor: '#059669', fillOpacity: 0.28 }}
                />
              )}
            </MapContainer>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-mono text-[#475569]">
              <MapPin className="w-3.5 h-3.5 inline mr-1" />
              {points.length} vertices selected
            </span>
            <button
              type="button"
              disabled={points.length < 3 || savingParcel}
              onClick={handleSaveParcel}
              className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white font-semibold hover:bg-slate-800 disabled:opacity-40"
            >
              {savingParcel ? 'Checking PostGIS Overlap...' : 'Save Parcel & Check Overlap →'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && bundle && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs">
          <h2 className="font-display font-bold text-base text-[#0F172A]">
            Step 3: PostGIS Area &amp; Real Satellite Analysis ({bundle.claim.claim_code})
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="font-mono text-[10px] text-[#475569]">POSTGIS PARCEL AREA</div>
              <div className="font-mono text-lg font-bold text-[#0F172A]">
                {bundle.parcel ? `${Number(bundle.parcel.area_ha).toFixed(2)} ha` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="font-mono text-[10px] text-[#475569]">COMPLETENESS</div>
              <div className="font-mono text-lg font-bold text-[#0F172A]">
                {bundle.claim.completeness}% • {bundle.claim.band}
              </div>
            </div>
          </div>

          {overlapFlag && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#DC2626] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{overlapFlag.message}</span>
            </div>
          )}

          {satEv?.summary && (
            <div className="p-4 rounded-lg bg-emerald-50/50 border border-emerald-200 space-y-1">
              <div className="font-semibold text-[#059669] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Real Copernicus Satellite Result Stored</span>
              </div>
              <div>
                Pre-Flood NDVI Median: <strong>{satEv.summary.pre_flood_ndvi_median ?? '—'}</strong> •
                Post-Flood NDVI Median: <strong>{satEv.summary.post_flood_ndvi_median ?? '—'}</strong>
              </div>
              <div className="font-mono text-[#0284C7] font-semibold">
                {satEv.summary.sar_label}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={analysing}
              onClick={handleRunSatellite}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
            >
              <Radar className={`w-4 h-4 ${analysing ? 'animate-spin' : ''}`} />
              <span>
                {analysing
                  ? 'Fetching Real Copernicus Sentinel-2 & Sentinel-1 (~15s)...'
                  : 'Run Real Satellite Analysis'}
              </span>
            </button>

            <button
              type="button"
              disabled={generatingInvites}
              onClick={handleGenerateInvites}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#0F172A] bg-white text-[#0F172A] font-semibold hover:bg-[#F8FAFC]"
            >
              <Users className="w-4 h-4" />
              <span>
                {generatingInvites ? 'Generating...' : 'Generate 3 One-Time Attestation Links →'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 4 */}
      {step === 4 && bundle && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Step 4: 3 One-Time Attestation Links ({bundle.claim.claim_code})
              </h2>
              <p className="text-[#475569]">
                Share each QR code or 6-digit code with 2 neighbours and 1 village official (valid
                72h).
              </p>
            </div>
            <button
              type="button"
              onClick={() => openClaim(bundle.claim.id)}
              className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Open Claim Detail →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {invites.map((inv) => (
              <div
                key={inv.token}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col items-center text-center space-y-2.5"
              >
                <div className="font-bold text-[#0F172A]">{inv.label}</div>
                <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                  <QRCodeSVG value={inv.full_url} size={96} />
                </div>
                <div className="font-mono text-base font-bold tracking-widest text-[#0284C7]">
                  {inv.code}
                </div>
                <button
                  type="button"
                  onClick={() => openAttest(inv.token)}
                  className="w-full py-2 rounded-lg bg-[#0F172A] text-white font-semibold hover:bg-slate-800"
                >
                  Open in Mobile Attest
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

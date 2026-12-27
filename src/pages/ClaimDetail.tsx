import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileCheck2,
  Layers,
  Radar,
  RefreshCw,
  Sliders,
  Users,
} from 'lucide-react';
import { MapContainer, Polygon, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  analyseClaim,
  createInvites,
  generatePacket,
  getClaim,
  getClaims,
  getPacketDownloadUrl,
  recordDecision,
  updateWeights,
  type ClaimBundle,
  type ClaimListItem,
  type GeneratedInvite,
  type GeoJsonFeaturePolygon,
  type GeoJsonPolygon,
  type SatelliteBundle,
} from '../lib/api';
import { useApp } from '../context/AppContext';
import { BandBadge } from '../components/StatusBadge';
import { NdviChart } from '../components/NdviChart';

const ITEM_META: { key: string; label: string; defaultWeight: number }[] = [
  { key: 'claimant', label: 'Claimant Identity (Synthetic)', defaultWeight: 10 },
  { key: 'parcel', label: 'Parcel Boundary Geometry', defaultWeight: 15 },
  { key: 'tenure', label: 'Tenure / Lease Record', defaultWeight: 15 },
  { key: 'pre_crop', label: 'Pre-Flood Crop Signal (Sentinel-2)', defaultWeight: 20 },
  { key: 'post_damage', label: 'Post-Flood Signal (SAR / NDVI)', defaultWeight: 20 },
  { key: 'officer_attest', label: 'Field Officer Attestation', defaultWeight: 10 },
  { key: 'neighbour_attest', label: 'Neighbour Witness Attestations', defaultWeight: 10 },
];

function geojsonToLatLngs(
  geojson: GeoJsonPolygon | GeoJsonFeaturePolygon | null | undefined
): [number, number][] {
  if (!geojson) return [];
  const geom = geojson.type === 'Feature' ? geojson.geometry : geojson;
  const ring = geom?.coordinates?.[0] ?? [];
  return ring.map(([lng, lat]) => [lat, lng]);
}

function computeCenter(pts: [number, number][]): [number, number] {
  if (pts.length === 0) return [18.215, 75.478];
  const lat = pts.reduce((acc, p) => acc + p[0], 0) / pts.length;
  const lng = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
  return [lat, lng];
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

export function ClaimDetail() {
  const { selectedClaimId, openClaim, openAttest, openVerify } = useApp();

  const [allClaims, setAllClaims] = useState<ClaimListItem[]>([]);
  const [bundle, setBundle] = useState<ClaimBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [baseLayer, setBaseLayer] = useState<'esri' | 'osm'>('esri');
  const [analysing, setAnalysing] = useState<boolean>(false);

  const [weightsOpen, setWeightsOpen] = useState<boolean>(false);
  const [draftWeights, setDraftWeights] = useState<Record<string, number>>({});
  const [savingWeights, setSavingWeights] = useState<boolean>(false);

  const [invites, setInvites] = useState<GeneratedInvite[]>([]);
  const [generatingInvites, setGeneratingInvites] = useState<boolean>(false);

  const [sealingPacket, setSealingPacket] = useState<boolean>(false);
  const [latestSealedPacketId, setLatestSealedPacketId] = useState<string | null>(null);

  const [decisionOutcome, setDecisionOutcome] = useState<string>('Approve for Further Action');
  const [decisionReason, setDecisionReason] = useState<string>('');
  const [savingDecision, setSavingDecision] = useState<boolean>(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadBundle = useCallback(
    async (targetId: string) => {
      setLoading(true);
      setError(null);
      try {
        const data = await getClaim(targetId);
        setBundle(data);
        setDraftWeights(data.score_detail.weights_used);
        if (data.packets.length > 0) {
          setLatestSealedPacketId(data.packets[0].id);
        } else {
          setLatestSealedPacketId(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load claim detail.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const list = await getClaims();
        if (cancelled) return;
        setAllClaims(list);

        if (selectedClaimId) {
          await loadBundle(selectedClaimId);
        } else if (list.length > 0) {
          const defaultClaim = list.find((c) => c.claim_code === 'CLM-009') ?? list[0];
          openClaim(defaultClaim.id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to connect to BIFROST API.');
          setLoading(false);
        }
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [selectedClaimId, loadBundle, openClaim]);

  const satBundle: SatelliteBundle | null = useMemo(() => {
    if (!bundle) return null;
    const ev = bundle.evidence.find((e) => e.kind === 'satellite_bundle');
    return (ev?.value as SatelliteBundle | undefined) ?? null;
  }, [bundle]);

  const parcelLatLngs = useMemo(
    () => geojsonToLatLngs(bundle?.parcel?.geojson),
    [bundle?.parcel?.geojson]
  );
  const mapCenter = useMemo(() => computeCenter(parcelLatLngs), [parcelLatLngs]);

  const handleRunAnalysis = async () => {
    if (!bundle) return;
    setAnalysing(true);
    setError(null);
    setActionMsg(null);
    try {
      const updated = await analyseClaim(bundle.claim.id);
      setBundle(updated);
      setActionMsg('Live Copernicus Sentinel-2 & Sentinel-1 analysis stored and hashed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Satellite analysis failed.');
    } finally {
      setAnalysing(false);
    }
  };

  const handleSaveWeights = async () => {
    if (!bundle) return;
    setSavingWeights(true);
    setError(null);
    try {
      const res = await updateWeights(bundle.claim.id, draftWeights);
      setBundle(res.claim_bundle);
      setActionMsg('Rule weights updated and logged to SHA-256 ledger.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save weights.');
    } finally {
      setSavingWeights(false);
    }
  };

  const handleCreateInvites = async () => {
    if (!bundle) return;
    setGeneratingInvites(true);
    setError(null);
    try {
      const res = await createInvites(bundle.claim.id);
      setInvites(res.invites);
      setActionMsg('Generated 3 single-use witness invites (valid 72h).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate invites.');
    } finally {
      setGeneratingInvites(false);
    }
  };

  const handleSealPacket = async () => {
    if (!bundle) return;
    setSealingPacket(true);
    setError(null);
    try {
      const res = await generatePacket(bundle.claim.id);
      setLatestSealedPacketId(res.packet.id);
      await loadBundle(bundle.claim.id);
      setActionMsg(`Sealed Draft Packet v${res.packet.version} uploaded & chained.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seal PDF packet.');
    } finally {
      setSealingPacket(false);
    }
  };

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    setSavingDecision(true);
    setError(null);
    try {
      const updated = await recordDecision(bundle.claim.id, decisionOutcome, decisionReason);
      setBundle(updated);
      setDecisionReason('');
      setActionMsg('Authorised officer decision recorded and chained to SHA-256 ledger.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record decision.');
    } finally {
      setSavingDecision(false);
    }
  };

  if (loading && !bundle) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center text-xs text-[#475569]">
        Loading claim bundle from FastAPI &amp; Supabase...
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-xs text-[#DC2626]">
        {error ?? 'No claims found in database. Run seed_synthetic or create a new claim.'}
      </div>
    );
  }

  const { claim, claimant, event, parcel, attestations, score_detail, overlapping_parcels } = bundle;
  const blocked = (claim.flags || []).some((f) => f.blocking);

  return (
    <div className="space-y-5">
      {/* Top Bar + Claim Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              {claim.claim_code} — {claimant?.name_synthetic ?? 'Synthetic Claimant'}
            </h1>
            <BandBadge band={claim.band} blocked={blocked} />
          </div>
          <p className="mt-1 text-xs text-[#475569]">
            {event?.title ?? 'Event'} • Tenure: {claimant?.tenure_type ?? 'unknown'} • Status:{' '}
            <strong className="font-mono text-[#0F172A]">{claim.status}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="claim-select" className="text-xs font-semibold text-[#475569]">
            Switch Claim:
          </label>
          <select
            id="claim-select"
            value={claim.id}
            onChange={(e) => openClaim(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono font-semibold text-[#0F172A]"
          >
            {allClaims.map((c) => (
              <option key={c.id} value={c.id}>
                {c.claim_code} ({c.completeness}%) — {c.claimant?.name_synthetic ?? 'Claimant'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-[#059669] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* 12-Col Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Map + NDVI + SAR */}
        <div className="lg:col-span-7 space-y-5">
          {/* Map Card */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-sm text-[#0F172A]">
                  PostGIS Parcel Boundary &amp; Overlap Check
                </h2>
                <p className="text-[11px] font-mono text-[#475569]">
                  {parcel ? `Area: ${Number(parcel.area_ha).toFixed(2)} ha (${parcel.source})` : 'No parcel mapped yet'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBaseLayer((b) => (b === 'esri' ? 'osm' : 'esri'))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-mono font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Layers className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>{baseLayer === 'esri' ? 'Esri Satellite' : 'OpenStreetMap'}</span>
                </button>

                <button
                  type="button"
                  disabled={!parcel || analysing}
                  onClick={handleRunAnalysis}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${analysing ? 'animate-spin' : ''}`} />
                  <span>
                    {analysing ? 'Fetching Copernicus Passes...' : 'Re-Run Live Satellite Analysis'}
                  </span>
                </button>
              </div>
            </div>

            {analysing && (
              <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-[#0284C7] font-mono">
                Fetching real Copernicus Sentinel-2 &amp; Sentinel-1 passes (~15s)...
              </div>
            )}

            <div className="h-[320px] w-full rounded-lg overflow-hidden border border-[#E2E8F0] relative z-0">
              <MapContainer
                center={mapCenter}
                zoom={15}
                scrollWheelZoom={false}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url={
                    baseLayer === 'osm'
                      ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                      : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
                  }
                  attribution={
                    baseLayer === 'osm' ? '&copy; OpenStreetMap' : 'Tiles &copy; Esri'
                  }
                />
                <RecenterMap center={mapCenter} />

                {overlapping_parcels.map((op) => {
                  const pts = geojsonToLatLngs(op.geojson);
                  if (pts.length === 0) return null;
                  return (
                    <Polygon
                      key={op.id}
                      positions={pts}
                      pathOptions={{
                        color: '#DC2626',
                        weight: 2,
                        dashArray: '5 4',
                        fillColor: '#DC2626',
                        fillOpacity: 0.32,
                      }}
                    />
                  );
                })}

                {parcelLatLngs.length > 0 && (
                  <Polygon
                    positions={parcelLatLngs}
                    pathOptions={{
                      color: blocked ? '#DC2626' : '#059669',
                      weight: 3,
                      fillColor: blocked ? '#DC2626' : '#0284C7',
                      fillOpacity: 0.25,
                    }}
                  />
                )}
              </MapContainer>
            </div>
          </div>

          {/* NDVI Chart */}
          <NdviChart
            series={satBundle?.ndvi?.series ?? []}
            eventStart={event?.start_date}
            eventEnd={event?.end_date}
            cloudGapCount={satBundle?.ndvi?.cloud_gap_count ?? 0}
          />

          {/* SAR Summary Box */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
                <Radar className="w-4 h-4 text-[#0284C7]" />
                <span>Sentinel-1 SAR Backscatter Summary</span>
              </h3>
              <span className="font-mono text-[11px] text-[#475569]">
                {satBundle?.sar?.source ?? 'ESA Sentinel-1 RTC'}
              </span>
            </div>

            {satBundle?.sar ? (
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0F172A]">
                  {satBundle.sar.label}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#475569]">PRE-FLOOD dB</div>
                    <div className="font-bold text-[#0F172A]">
                      {satBundle.sar.pre_db_median ?? '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#475569]">DURING MIN dB</div>
                    <div className="font-bold text-[#0284C7]">
                      {satBundle.sar.during_db_min_median ?? '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#475569]">dB DROP</div>
                    <div className="font-bold text-[#0F172A]">
                      {satBundle.sar.db_drop ?? '—'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#475569]">
                No Sentinel-1 SAR evidence recorded yet.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Scoring, Witnesses, Uncertainties, PDF & Decision */}
        <div className="lg:col-span-5 space-y-5">
          {/* Completeness & 7-Item Checklist + Weight Tuner */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase text-[#475569]">
                  Deterministic Completeness
                </div>
                <div className="font-display text-3xl font-bold text-[#0F172A]">
                  {score_detail.completeness}%
                </div>
              </div>
              <BandBadge band={score_detail.band} blocked={blocked} />
            </div>

            <div className="space-y-1.5">
              {ITEM_META.map((item) => {
                const state = claim.evidence_state?.[item.key] ?? 'missing';
                const w = score_detail.weights_used?.[item.key] ?? item.defaultWeight;
                const mult = state === 'present' ? 1 : state === 'partial' ? 0.5 : 0;
                const earned = state === 'na' ? 0 : w * mult;
                const pillCls =
                  state === 'present'
                    ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                    : state === 'partial'
                    ? 'bg-amber-50 text-[#D97706] border-amber-200'
                    : state === 'missing'
                    ? 'bg-red-50 text-[#DC2626] border-red-200'
                    : 'bg-slate-100 text-[#475569] border-slate-200';

                return (
                  <div
                    key={item.key}
                    className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-[#0F172A] truncate">{item.label}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] text-[#475569]">
                        {state === 'na' ? 'N/A' : `${earned}/${w}`}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-semibold uppercase ${pillCls}`}
                      >
                        {state}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Collapsible Adjust Rule Weights */}
            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                onClick={() => setWeightsOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-[#0F172A]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>Adjust Rule Weights</span>
                </span>
                {weightsOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {weightsOpen && (
                <div className="mt-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                  {ITEM_META.map((item) => (
                    <div key={item.key} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#475569] truncate">{item.label}</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={draftWeights[item.key] ?? item.defaultWeight}
                        onChange={(e) =>
                          setDraftWeights((prev) => ({
                            ...prev,
                            [item.key]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-16 px-2 py-1 rounded border border-[#E2E8F0] bg-white font-mono text-right"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={savingWeights}
                    onClick={handleSaveWeights}
                    className="w-full py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingWeights ? 'Recalculating...' : 'Apply & Persist Rule Weights'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Witness Attestations + Generate 3 Invites */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#0284C7]" />
                <span>Witness Attestations ({attestations.length})</span>
              </h2>
              <button
                type="button"
                disabled={generatingInvites}
                onClick={handleCreateInvites}
                className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
              >
                {generatingInvites ? 'Generating...' : 'Generate 3 Witness Invites'}
              </button>
            </div>

            {attestations.length === 0 ? (
              <p className="text-xs text-[#475569]">No witness statements recorded yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {attestations.map((att) => (
                  <div
                    key={att.id}
                    className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0F172A] truncate">
                        {att.attester_name}
                      </span>
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0]">
                        {att.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      {att.relationship} • Crop: {att.crop_before}
                    </div>
                    <p className="text-[11px] text-[#0F172A] leading-snug">{att.observation}</p>
                  </div>
                ))}
              </div>
            )}

            {invites.length > 0 && (
              <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                <div className="text-[11px] font-mono font-semibold text-[#059669]">
                  ONE-TIME INVITES (COPIED ONCE — HASHED IN DB):
                </div>
                {invites.map((inv) => (
                  <div
                    key={inv.token}
                    className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A]">{inv.label}</div>
                      <div className="font-mono text-[11px] text-[#0284C7]">
                        Code: <strong>{inv.code}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAttest(inv.token)}
                      className="px-2.5 py-1 rounded bg-[#0F172A] text-white text-[11px] font-semibold shrink-0"
                    >
                      Open in Mobile Attest
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Uncertainties & Limitations */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
            <h2 className="font-display font-bold text-sm text-[#D97706] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>Uncertainties &amp; Limitations</span>
            </h2>
            {claim.flags && claim.flags.length > 0 ? (
              <ul className="space-y-1 text-xs text-[#0F172A] list-disc pl-4">
                {claim.flags.map((f) => (
                  <li key={f.code}>
                    <strong className="font-mono text-[11px]">{f.code}:</strong> {f.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#475569]">
                No extra uncertainty flags recorded; sensor &amp; volunteer caveats still apply.
              </p>
            )}
          </div>

          {/* Generate Sealed PDF Packet & Officer Decision */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-4">
            <div className="space-y-2">
              <button
                type="button"
                disabled={sealingPacket}
                onClick={handleSealPacket}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>
                  {sealingPacket ? 'Generating & Sealing PDF...' : 'Generate Sealed PDF Packet (PDF + QR)'}
                </span>
              </button>

              {latestSealedPacketId && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={getPacketDownloadUrl(latestSealedPacketId)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                  >
                    <Download className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Download PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openVerify(latestSealedPacketId)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0284C7] hover:bg-slate-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Public QR Verify</span>
                  </button>
                </div>
              )}
            </div>

            <form
              onSubmit={handleDecision}
              className="pt-3 border-t border-[#E2E8F0] space-y-3 text-xs"
            >
              <div>
                <h3 className="font-display font-bold text-sm text-[#0F172A]">
                  Record Officer Decision
                </h3>
                <p className="text-[11px] text-[#475569]">
                  The authorised officer decides outside the score. Written reason (min 5 chars) is
                  required.
                </p>
              </div>

              {claim.decision_outcome && (
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                  <div>
                    <strong>Recorded:</strong> {claim.decision_outcome}
                  </div>
                  <div className="text-[#475569]">{claim.decision_reason}</div>
                </div>
              )}

              <select
                value={decisionOutcome}
                onChange={(e) => setDecisionOutcome(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
              >
                <option value="Approve for Further Action">Approve for Further Action</option>
                <option value="Request Field Visit">Request Field Visit</option>
                <option value="Hold for Clarification">Hold for Clarification</option>
              </select>

              <textarea
                rows={2}
                required
                minLength={5}
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                placeholder="Written officer reason (min 5 characters)..."
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
              />

              <button
                type="submit"
                disabled={savingDecision}
                className="w-full py-2 rounded-lg border border-[#0F172A] bg-white text-[#0F172A] font-semibold hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                {savingDecision ? 'Recording...' : 'Record Authorised Officer Decision'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

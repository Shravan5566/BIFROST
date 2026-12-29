import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Radar, RefreshCw } from 'lucide-react';
import { MapContainer, Polygon, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { EnrichedClaim } from '../context/AppContext';

export type MapMode = 'satellite' | 'split' | 'sar' | 'ndvi';
export type BaseLayer = 'esri' | 'osm' | 'bhuvan';

const SINA_RIVER_CORRIDOR: [number, number][] = [
  [17.842, 75.412],
  [17.847, 75.416],
  [17.851, 75.420],
  [17.855, 75.423],
  [17.860, 75.428],
  [17.865, 75.433],
];

const PIPELINE_STEPS = [
  'Cloud Score+ Mask',
  'Sentinel-2 Median NDVI',
  'Sentinel-1 VV -16 dB',
  'JRC Permanent Water Mask',
];

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15, { animate: true });
  }, [center, map]);
  return null;
}

export function ParcelMap({
  claims,
  selectedClaim,
  onSelectClaim,
  height = '340px',
  showControls = false,
  onReRunAnalysis,
}: {
  claims: EnrichedClaim[];
  selectedClaim: EnrichedClaim;
  onSelectClaim?: (id: string) => void;
  height?: string;
  showControls?: boolean;
  onReRunAnalysis?: () => Promise<void> | void;
}) {
  const [mode, setMode] = useState<MapMode>('satellite');
  const [baseLayer, setBaseLayer] = useState<BaseLayer>('esri');
  const [splitPct, setSplitPct] = useState<number>(50);
  const [dragging, setDragging] = useState<boolean>(false);
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanStep, setScanStep] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onSweep = () => {
      setMode('split');
      setSplitPct(20);
      setTimeout(() => setSplitPct(82), 600);
      setTimeout(() => setSplitPct(50), 1400);
    };
    window.addEventListener('bifrost:split-sweep', onSweep);
    return () => window.removeEventListener('bifrost:split-sweep', onSweep);
  }, []);

  const preFloodNdvi =
    selectedClaim.ndviSeries.find((p) => p.date === '2025-09-06')?.ndvi ?? 0.74;

  const updateSplitFromClientX = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(8, Math.min(92, pct)));
  };

  useEffect(() => {
    if (!dragging || mode !== 'split') return;
    const onWinMouseMove = (e: MouseEvent) => updateSplitFromClientX(e.clientX);
    const onWinTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updateSplitFromClientX(e.touches[0].clientX);
    };
    const stop = () => setDragging(false);
    window.addEventListener('mousemove', onWinMouseMove);
    window.addEventListener('mouseup', stop);
    window.addEventListener('touchmove', onWinTouchMove);
    window.addEventListener('touchend', stop);
    return () => {
      window.removeEventListener('mousemove', onWinMouseMove);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('touchmove', onWinTouchMove);
      window.removeEventListener('touchend', stop);
    };
  }, [dragging, mode]);

  const handleTriggerScan = async () => {
    if (scanning) return;
    setScanning(true);
    setScanStep(0);
    const interval = setInterval(() => {
      setScanStep((prev) => (prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev));
    }, 420);

    setTimeout(async () => {
      clearInterval(interval);
      setScanning(false);
      await onReRunAnalysis?.();
    }, 1800);
  };

  const tileUrl =
    baseLayer === 'osm'
      ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

  const tileAttribution =
    baseLayer === 'osm'
      ? '&copy; OpenStreetMap contributors'
      : 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics';

  return (
    <div className="space-y-3">
      {showControls && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Segmented Mode Pills */}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            {(
              [
                { id: 'satellite', label: 'Satellite Parcel' },
                { id: 'split', label: 'Before vs After Split-Scan' },
                { id: 'sar', label: 'SAR Flood Layer (-16 dB)' },
                { id: 'ndvi', label: 'NDVI Vegetation Layer' },
              ] as { id: MapMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  mode === m.id
                    ? 'bg-white text-[#0F172A] border border-[#E2E8F0] shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {/* Base Layer Toggle */}
            <button
              type="button"
              onClick={() =>
                setBaseLayer((prev) =>
                  prev === 'esri' ? 'osm' : prev === 'osm' ? 'bhuvan' : 'esri'
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-mono font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              title="Toggle Satellite / OSM / Simulated ISRO Bhuvan Land-Use"
            >
              <Layers className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>
                {baseLayer === 'esri'
                  ? 'Esri Satellite'
                  : baseLayer === 'osm'
                  ? 'OpenStreetMap'
                  : 'ISRO Bhuvan LULC'}
              </span>
            </button>

            {/* Re-Run Satellite Analysis */}
            <button
              type="button"
              onClick={handleTriggerScan}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? 'Scanning...' : 'Re-Run Satellite Analysis'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Map Container with Split-Scan & Laser Sweep Overlays */}
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] relative z-0 select-none"
      >
        <MapContainer
          center={selectedClaim.centroid}
          zoom={15}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer attribution={tileAttribution} url={tileUrl} />
          <MapRecenter center={selectedClaim.centroid} />

          {/* Sina River Blue Corridor */}
          <Polyline
            positions={SINA_RIVER_CORRIDOR}
            pathOptions={{
              color: '#0284C7',
              weight: 6,
              opacity: 0.72,
            }}
          />

          {claims.map((claim) => {
            const isSelected = claim.id === selectedClaim.id;
            const color = claim.scoreResult.blocked
              ? '#DC2626'
              : mode === 'ndvi'
              ? '#059669'
              : mode === 'sar' || claim.sarWaterSharePct >= 50
              ? '#0284C7'
              : claim.isControlParcel
              ? '#059669'
              : '#D97706';

            return (
              <Polygon
                key={claim.id}
                positions={claim.polygon}
                pathOptions={{
                  color: isSelected ? '#FFFFFF' : color,
                  weight: isSelected ? 3 : 1.5,
                  fillColor: color,
                  fillOpacity: isSelected ? 0.38 : 0.16,
                }}
                eventHandlers={{
                  click: () => onSelectClaim?.(claim.id),
                }}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <div className="font-bold text-[#0F172A]">
                      {claim.id} • {claim.claimantLabel}
                    </div>
                    <div className="text-[#475569]">
                      {claim.village} • {claim.areaHectares} ha ({claim.crop})
                    </div>
                    <div className="mt-1 font-mono text-[11px]">
                      SAR Water: {claim.sarWaterSharePct}% | Score: {claim.scoreResult.score}%
                    </div>
                  </div>
                </Popup>
              </Polygon>
            );
          })}

          {/* Overlapping claim polygon in pulsing crimson when overlapping_parcel active */}
          {selectedClaim.overlapPolygon &&
            selectedClaim.blockingFlags.includes('overlapping_parcel') && (
              <Polygon
                positions={selectedClaim.overlapPolygon}
                pathOptions={{
                  color: '#DC2626',
                  weight: 2.5,
                  dashArray: '5 4',
                  fillColor: '#DC2626',
                  fillOpacity: 0.48,
                }}
              />
            )}
        </MapContainer>

        {/* Simulated ISRO Bhuvan Land-Use tint */}
        {baseLayer === 'bhuvan' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[400] bg-amber-500/10 mix-blend-multiply"
          />
        )}

        {/* SAR Flood Layer Overlay */}
        {mode === 'sar' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[410] bg-sky-500/20"
          />
        )}

        {/* NDVI Vegetation Layer Overlay */}
        {mode === 'ndvi' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[410] bg-emerald-500/20"
          />
        )}

        {/* Interactive Before vs After Split-Scan Overlay */}
        {mode === 'split' && (
          <div className="absolute inset-0 z-[420] pointer-events-none">
            {/* Left Side: Pre-Flood Healthy Sentinel-2 NDVI (Emerald) */}
            <div
              className="absolute inset-y-0 left-0 bg-emerald-500/25 border-r border-white/60"
              style={{ width: `${splitPct}%` }}
            />
            {/* Right Side: Post-Flood Sentinel-1 SAR Inundation (Electric Cyan) */}
            <div
              className="absolute inset-y-0 right-0 bg-sky-500/28"
              style={{ width: `${100 - splitPct}%` }}
            />

            {/* Floating Pill Badges */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 border border-emerald-200 shadow-sm font-mono text-[11px] font-semibold text-[#059669]">
              Pre-Flood NDVI: {preFloodNdvi.toFixed(2)} (Healthy Crop)
            </div>
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/95 border border-sky-200 shadow-sm font-mono text-[11px] font-semibold text-[#0284C7]">
              Share of parcel showing water on pass of 24 Sep: {selectedClaim.sarWaterSharePct}%
            </div>

            {/* Draggable Vertical Divider Handle */}
            <div
              role="slider"
              aria-label="Before and after split-scan divider"
              aria-valuemin={8}
              aria-valuemax={92}
              aria-valuenow={Math.round(splitPct)}
              tabIndex={0}
              onMouseDown={() => setDragging(true)}
              onTouchStart={() => setDragging(true)}
              style={{ left: `${splitPct}%` }}
              className="pointer-events-auto absolute inset-y-0 -translate-x-1/2 w-1 bifrost-spectral-bar cursor-ew-resize flex items-center justify-center shadow-lg"
            >
              <div className="w-7 h-7 rounded-full bg-white border-2 border-[#0284C7] shadow-md flex items-center justify-center text-[10px] font-mono font-bold text-[#0F172A]">
                ⇄
              </div>
            </div>
          </div>
        )}

        {/* 1.8s Laser-Sweep Animation & Processing Steps */}
        <AnimatePresence>
          {scanning && (
            <div className="absolute inset-0 z-[450] pointer-events-none">
              <motion.div
                initial={{ top: '0%' }}
                animate={{ top: '100%' }}
                transition={{ duration: 1.75, ease: 'easeInOut' }}
                className="absolute inset-x-0 h-1 bifrost-spectral-bar shadow-[0_0_18px_rgba(2,132,199,0.8)]"
              />
              <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-[#0F172A]/90 text-white font-mono text-[11px] flex items-center gap-2 shadow-md">
                <Radar className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
                <span>{PIPELINE_STEPS[scanStep]}</span>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

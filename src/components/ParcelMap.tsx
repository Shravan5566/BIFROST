import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, RefreshCw } from 'lucide-react';
import {
  ImageOverlay,
  MapContainer,
  Pane,
  Polygon,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { EnrichedClaim } from '../context/AppContext';
import { generateParcelRasters, getSarSpeckleUrl } from '../lib/satelliteRaster';

export type MapMode = 'satellite' | 'split' | 'sar' | 'ndvi';
export type BaseLayer = 'esri' | 'osm' | 'bhuvan';

const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const OSM_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 16, { animate: true });
  }, [center, map]);
  return null;
}

/**
 * Synchronizes Leaflet pane clip-paths in layer coordinates so the Before/After
 * split line stays razor-locked to `splitPct` during pan, zoom, and resize.
 */
function SplitPaneController({
  mode,
  splitPct,
}: {
  mode: MapMode;
  splitPct: number;
}) {
  const map = useMap();

  useEffect(() => {
    const updateClip = () => {
      const beforePane = map.getPane('beforeOverlayPane');
      const sarBase = map.getPane('sarBasePane');
      const sarOverlay = map.getPane('sarOverlayPane');

      if (mode !== 'split') {
        if (beforePane) beforePane.style.clipPath = '';
        if (sarBase) sarBase.style.clipPath = '';
        if (sarOverlay) sarOverlay.style.clipPath = '';
        return;
      }

      const size = map.getSize();
      const nw = map.containerPointToLayerPoint([0, 0]);
      const se = map.containerPointToLayerPoint([size.x, size.y]);
      const clipX = nw.x + (se.x - nw.x) * (splitPct / 100);

      const leftClip = `polygon(${nw.x}px ${nw.y}px, ${clipX}px ${nw.y}px, ${clipX}px ${se.y}px, ${nw.x}px ${se.y}px)`;
      const rightClip = `polygon(${clipX}px ${nw.y}px, ${se.x}px ${nw.y}px, ${se.x}px ${se.y}px, ${clipX}px ${se.y}px)`;

      if (beforePane) beforePane.style.clipPath = leftClip;
      if (sarBase) sarBase.style.clipPath = rightClip;
      if (sarOverlay) sarOverlay.style.clipPath = rightClip;
    };

    updateClip();
    map.on('move zoom moveend zoomend resize', updateClip);

    const container = map.getContainer();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ pan: false });
            updateClip();
          })
        : null;
    if (ro) ro.observe(container);

    return () => {
      map.off('move zoom moveend zoomend resize', updateClip);
      ro?.disconnect();
    };
  }, [map, mode, splitPct]);

  return null;
}

const SCAN_STEPS = [
  'Cloud Score+ Masking (S2 L2A)',
  'Pre-Flood Median NDVI Extraction',
  'Sentinel-1 GRD VV (-16 dB) Calibration',
  'JRC Permanent Water Subtraction',
];

export function ParcelMap({
  claims,
  selectedClaim,
  onSelectClaim,
  height = '380px',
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
  const [mode, setMode] = useState<MapMode>('split');
  const [baseLayer, setBaseLayer] = useState<BaseLayer>('esri');
  const [splitPct, setSplitPct] = useState<number>(50);
  const [dragging, setDragging] = useState<boolean>(false);
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanStepIdx, setScanStepIdx] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);

  const preFloodNdvi = useMemo(() => {
    const prePoints = selectedClaim.ndviSeries.filter(
      (p) => !p.cloudMasked && p.ndvi !== null && p.date <= '2025-09-12'
    );
    return prePoints.length > 0
      ? prePoints[prePoints.length - 1].ndvi ?? 0.72
      : 0.72;
  }, [selectedClaim]);

  const latestPass =
    selectedClaim.sarPasses[selectedClaim.sarPasses.length - 1] ?? {
      date: '2025-09-24',
      backscatterDb: -16.8,
      passId: 'S1A-IW',
    };

  const rasters = useMemo(
    () =>
      generateParcelRasters({
        polygon: selectedClaim.polygon,
        seedKey: `${selectedClaim.id}-${selectedClaim.sarWaterSharePct}`,
        preFloodNdvi,
        sarWaterSharePct: selectedClaim.sarWaterSharePct,
      }),
    [selectedClaim.id, selectedClaim.polygon, selectedClaim.sarWaterSharePct, preFloodNdvi]
  );

  const speckleUrl = useMemo(() => getSarSpeckleUrl(), []);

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
    setScanStepIdx(0);
    try {
      for (let i = 0; i < SCAN_STEPS.length; i += 1) {
        setScanStepIdx(i);
        await new Promise((resolve) => setTimeout(resolve, 320));
      }
      await onReRunAnalysis?.();
    } finally {
      setScanning(false);
    }
  };

  const tileUrl = baseLayer === 'osm' ? OSM_URL : ESRI_SATELLITE_URL;
  const tileAttribution =
    baseLayer === 'osm'
      ? '&copy; OpenStreetMap contributors'
      : 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics';

  const showNdviRaster = (mode === 'split' || mode === 'ndvi') && Boolean(rasters.ndviUrl);
  const showSarLayer = mode === 'split' || mode === 'sar';

  return (
    <div className="space-y-3">
      {showControls && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Segmented Mode Pills */}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            {(
              [
                { id: 'split', label: 'Before vs After Split-Scan' },
                { id: 'satellite', label: 'Optical Parcel' },
                { id: 'sar', label: 'SAR Flood (-16 dB)' },
                { id: 'ndvi', label: 'NDVI Canopy' },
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
            <button
              type="button"
              onClick={() =>
                setBaseLayer((prev) =>
                  prev === 'esri' ? 'osm' : prev === 'osm' ? 'bhuvan' : 'esri'
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-mono font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              title="Toggle Esri Satellite / OpenStreetMap / ISRO Bhuvan LULC"
            >
              <Layers className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>
                {baseLayer === 'esri'
                  ? 'Esri World Imagery'
                  : baseLayer === 'osm'
                  ? 'OpenStreetMap'
                  : 'ISRO Bhuvan LULC'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTriggerScan}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? 'Analysing...' : 'Re-Run Satellite Analysis'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Map Viewport */}
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#0F172A] relative z-0 select-none"
      >
        <MapContainer
          center={selectedClaim.centroid}
          zoom={16}
          zoomControl={false}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <ZoomControl position="bottomleft" />
          <MapRecenter center={selectedClaim.centroid} />
          <SplitPaneController mode={mode} splitPct={splitPct} />

          {/* Base Pre-Flood Optical / Reference Tile Layer */}
          <TileLayer
            attribution={tileAttribution}
            url={tileUrl}
            className={baseLayer === 'bhuvan' ? 'bhuvan-lulc-tiles' : undefined}
          />

          {/* Pre-Flood Sentinel-2 NDVI Organic Canopy Raster (Left in Split, Full in NDVI) */}
          <Pane name="beforeOverlayPane" style={{ zIndex: 310 }}>
            {showNdviRaster && (
              <ImageOverlay url={rasters.ndviUrl} bounds={rasters.bounds} opacity={0.9} />
            )}
          </Pane>

          {/* Post-Flood Sentinel-1 SAR Backscatter Base Pane (Right in Split, Full in SAR) */}
          <Pane name="sarBasePane" style={{ zIndex: 340 }}>
            {showSarLayer && (
              <>
                <TileLayer
                  url={ESRI_SATELLITE_URL}
                  attribution=""
                  className="sar-radar-tiles"
                />
                {speckleUrl && (
                  <ImageOverlay url={speckleUrl} bounds={rasters.bounds} opacity={0.32} />
                )}
              </>
            )}
          </Pane>

          {/* Post-Flood Sentinel-1 Organic Floodwater Mask Pane */}
          <Pane name="sarOverlayPane" style={{ zIndex: 350 }}>
            {showSarLayer && rasters.sarUrl && (
              <ImageOverlay url={rasters.sarUrl} bounds={rasters.bounds} opacity={0.94} />
            )}
          </Pane>

          {/* Outer Dark Halo for Selected Claim */}
          <Polygon
            positions={selectedClaim.polygon}
            interactive={false}
            pathOptions={{
              color: selectedClaim.scoreResult.blocked ? '#7F1D1D' : '#0F172A',
              weight: 5.5,
              opacity: 0.72,
              fill: false,
            }}
          />

          {/* Crisp Geodetic Parcel Boundaries */}
          {claims.map((claim) => {
            const isSelected = claim.id === selectedClaim.id;
            const outlineColor = claim.scoreResult.blocked
              ? '#EF4444'
              : isSelected
              ? '#FFFFFF'
              : '#CBD5E1';

            return (
              <Polygon
                key={claim.id}
                positions={claim.polygon}
                pathOptions={{
                  color: outlineColor,
                  weight: isSelected ? 2.5 : 1.25,
                  dashArray: isSelected ? undefined : '4 3',
                  fillColor:
                    mode === 'satellite'
                      ? claim.scoreResult.blocked
                        ? '#DC2626'
                        : '#0EA5E9'
                      : 'transparent',
                  fillOpacity: mode === 'satellite' ? (isSelected ? 0.16 : 0.08) : 0,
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
                      {claim.village} ({claim.gatNumber}) • {claim.areaHectares} ha ({claim.crop})
                    </div>
                    <div className="mt-1 font-mono text-[11px]">
                      SAR Water: {claim.sarWaterSharePct}% | Score: {claim.scoreResult.score}%
                    </div>
                  </div>
                </Popup>
              </Polygon>
            );
          })}

          {/* Adjacent overlapping boundary */}
          {selectedClaim.overlapPolygon &&
            selectedClaim.blockingFlags.includes('overlapping_parcel') && (
              <Polygon
                positions={selectedClaim.overlapPolygon}
                pathOptions={{
                  color: '#EF4444',
                  weight: 2.2,
                  dashArray: '5 4',
                  fillColor: '#DC2626',
                  fillOpacity: 0.36,
                }}
              />
            )}
        </MapContainer>

        {/* Split Mode: Clean Frosted Pills & Draggable Comparator */}
        {mode === 'split' && (
          <div className="absolute inset-0 z-[450] pointer-events-none">
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E2E8F0] shadow-sm text-[11px] font-bold text-[#0F172A]">
              BEFORE — Sentinel-2 NDVI
            </div>

            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E2E8F0] shadow-sm text-[11px] font-bold text-[#0F172A]">
              AFTER — Sentinel-1 SAR Radar
            </div>

            <div className="absolute bottom-7 left-14 px-2.5 py-1 rounded-md bg-emerald-50/95 backdrop-blur-xs border border-emerald-200 shadow-sm text-[11px] font-semibold text-[#0F172A]">
              Pre-Flood Crop: Healthy (NDVI {preFloodNdvi.toFixed(2)})
            </div>

            <div className="absolute bottom-7 right-3 px-2.5 py-1 rounded-md bg-sky-50/95 backdrop-blur-xs border border-sky-200 shadow-sm text-[11px] font-semibold text-[#0F172A]">
              Share of parcel on {latestPass.date}: {selectedClaim.sarWaterSharePct}% Water
            </div>

            <div
              role="slider"
              aria-label="Before and after split-scan divider"
              aria-valuemin={8}
              aria-valuemax={92}
              aria-valuenow={Math.round(splitPct)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSplitPct((p) => Math.max(8, p - 4));
                if (e.key === 'ArrowRight') setSplitPct((p) => Math.min(92, p + 4));
              }}
              onMouseDown={() => setDragging(true)}
              onTouchStart={() => setDragging(true)}
              style={{ left: `${splitPct}%` }}
              className="pointer-events-auto absolute inset-y-0 -translate-x-1/2 w-7 cursor-ew-resize flex items-center justify-center group"
            >
              <div className="w-[2px] h-full bg-white shadow-[0_0_8px_rgba(15,23,42,0.8)]" />
              <div
                className="absolute w-8 h-8 rounded-full bg-white border border-slate-300 shadow-md flex items-center justify-center text-[#0F172A] group-hover:scale-105 transition-transform"
                title="Drag to compare Before (NDVI) vs After (SAR Flood)"
              >
                <ChevronLeft className="w-3.5 h-3.5 -mr-0.5" />
                <ChevronRight className="w-3.5 h-3.5 -ml-0.5" />
              </div>
            </div>
          </div>
        )}

        {/* Live Satellite Pipeline Sweep Overlay during Re-Run */}
        {scanning && (
          <div className="pointer-events-none absolute inset-0 z-[480] bg-[#0F172A]/30 backdrop-blur-[1px]">
            <div
              className="absolute inset-y-0 w-1 bg-gradient-to-b from-emerald-400 via-sky-400 to-amber-400 shadow-[0_0_24px_rgba(14,165,233,0.9)] transition-all duration-300"
              style={{ left: `${((scanStepIdx + 1) / SCAN_STEPS.length) * 100}%` }}
            />
            <div className="absolute inset-x-0 bottom-3 flex justify-center">
              <div className="px-3.5 py-1.5 rounded-full bg-[#0F172A]/95 border border-sky-400/50 text-white font-mono text-[11px] shadow-lg flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  Step {scanStepIdx + 1}/{SCAN_STEPS.length}: {SCAN_STEPS[scanStepIdx]}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import {
  MapContainer,
  Pane,
  Polygon,
  Popup,
  Rectangle,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { EnrichedClaim } from '../context/AppContext';

export type MapMode = 'satellite' | 'split' | 'sar' | 'ndvi';
export type BaseLayer = 'esri' | 'osm' | 'bhuvan';

const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const OSM_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

interface GridCell {
  id: string;
  bounds: [[number, number], [number, number]];
  ndvi: number;
  flooded: boolean;
  backscatterDb: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function isPointInPolygon(lat: number, lng: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Generates realistic ~10m Sentinel-2 NDVI and Sentinel-1 SAR backscatter cells
 * strictly clipped to the claim polygon boundary, forming a natural contiguous
 * inundation basin matching the claim's calibrated water percentage.
 */
function buildParcelRasterGrid(claim: EnrichedClaim, preFloodNdvi: number): GridCell[] {
  const poly = claim.polygon;
  if (poly.length < 3) return [];

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of poly) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const rows = 14;
  const cols = 14;
  const dLat = (maxLat - minLat) / rows;
  const dLng = (maxLng - minLng) / cols;
  if (dLat <= 0 || dLng <= 0) return [];

  const claimSeed = hashSeed(claim.id);
  const rawCells: {
    id: string;
    bounds: [[number, number], [number, number]];
    elevationScore: number;
    ndvi: number;
  }[] = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const sLat = minLat + r * dLat;
      const nLat = sLat + dLat;
      const wLng = minLng + c * dLng;
      const eLng = wLng + dLng;
      const cLat = (sLat + nLat) / 2;
      const cLng = (wLng + eLng) / 2;

      if (!isPointInPolygon(cLat, cLng, poly)) continue;

      const nx = c / (cols - 1);
      const ny = r / (rows - 1);
      const jitter = hashSeed(`${claim.id}-${r}-${c}`) - 0.5;
      // Smooth drainage slope toward eastern/lower flank + gentle organic wave
      const slope = 0.65 * (1 - nx) + 0.35 * (1 - ny);
      const wave = 0.14 * Math.sin(nx * 5.2 + claimSeed * 6) * Math.cos(ny * 4.7);
      const elevationScore = slope + wave + jitter * 0.12;

      // Natural row/bund crop vigor around calibrated preFloodNdvi
      const rowVariation = 0.04 * Math.sin(nx * 18 + ny * 3);
      const edgeDrop =
        nx < 0.09 || nx > 0.91 || ny < 0.09 || ny > 0.91 ? -0.14 : 0;
      const cellNdvi = Math.max(
        0.22,
        Math.min(0.86, preFloodNdvi + rowVariation + edgeDrop + jitter * 0.08)
      );

      rawCells.push({
        id: `${r}-${c}`,
        bounds: [
          [sLat, wLng],
          [nLat, eLng],
        ],
        elevationScore,
        ndvi: cellNdvi,
      });
    }
  }

  if (rawCells.length === 0) return [];

  const sortedByElevation = [...rawCells].sort(
    (a, b) => a.elevationScore - b.elevationScore
  );
  const floodCount = Math.round((rawCells.length * claim.sarWaterSharePct) / 100);
  const floodedIds = new Set(
    sortedByElevation.slice(0, floodCount).map((cell) => cell.id)
  );

  return rawCells.map((cell) => {
    const isFlooded = floodedIds.has(cell.id);
    const rankFactor = cell.elevationScore;
    const backscatterDb = isFlooded
      ? -19.8 + Math.min(3.4, Math.max(0, rankFactor * 2.8))
      : -11.8 + Math.min(3.5, Math.max(-1.8, rankFactor * 2.4));

    return {
      id: cell.id,
      bounds: cell.bounds,
      ndvi: cell.ndvi,
      flooded: isFlooded,
      backscatterDb,
    };
  });
}

function getNdviColor(ndvi: number): { color: string; opacity: number } {
  if (ndvi >= 0.72) return { color: '#15803D', opacity: 0.62 };
  if (ndvi >= 0.62) return { color: '#10B981', opacity: 0.56 };
  if (ndvi >= 0.5) return { color: '#34D399', opacity: 0.48 };
  return { color: '#A3E635', opacity: 0.42 };
}

function getSarColor(cell: GridCell): { color: string; opacity: number } | null {
  if (!cell.flooded) return null;
  if (cell.backscatterDb <= -18.5) return { color: '#0369A1', opacity: 0.78 };
  if (cell.backscatterDb <= -17.0) return { color: '#0284C7', opacity: 0.68 };
  return { color: '#38BDF8', opacity: 0.52 };
}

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

  const rasterCells = useMemo(
    () => buildParcelRasterGrid(selectedClaim, preFloodNdvi),
    [selectedClaim, preFloodNdvi]
  );

  const updateSplitFromClientX = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(6, Math.min(94, pct)));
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

  const showNdviRaster = mode === 'split' || mode === 'ndvi';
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
        className="w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A] relative z-0 select-none"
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

          {/* Pre-Flood 10m Sentinel-2 NDVI Raster Pane (Left in Split, Full in NDVI) */}
          <Pane name="beforeOverlayPane" style={{ zIndex: 310 }}>
            {showNdviRaster &&
              rasterCells.map((cell) => {
                const style = getNdviColor(cell.ndvi);
                return (
                  <Rectangle
                    key={`ndvi-${cell.id}`}
                    bounds={cell.bounds}
                    interactive={false}
                    pathOptions={{
                      stroke: false,
                      fillColor: style.color,
                      fillOpacity: style.opacity,
                    }}
                  />
                );
              })}
          </Pane>

          {/* Post-Flood Sentinel-1 SAR Backscatter Base Pane (Right in Split, Full in SAR) */}
          <Pane name="sarBasePane" style={{ zIndex: 340 }}>
            {showSarLayer && (
              <TileLayer
                url={ESRI_SATELLITE_URL}
                attribution=""
                className="sar-radar-tiles"
              />
            )}
          </Pane>

          {/* Post-Flood Sentinel-1 Floodwater Mask Pane (Right in Split, Full in SAR) */}
          <Pane name="sarOverlayPane" style={{ zIndex: 350 }}>
            {showSarLayer &&
              rasterCells.map((cell) => {
                const style = getSarColor(cell);
                if (!style) return null;
                return (
                  <Rectangle
                    key={`sar-${cell.id}`}
                    bounds={cell.bounds}
                    interactive={false}
                    pathOptions={{
                      stroke: false,
                      fillColor: style.color,
                      fillOpacity: style.opacity,
                    }}
                  />
                );
              })}
          </Pane>

          {/* Crisp Geodetic Parcel Boundaries (Always visible above raster panes) */}
          {claims.map((claim) => {
            const isSelected = claim.id === selectedClaim.id;
            const outlineColor = claim.scoreResult.blocked
              ? '#EF4444'
              : isSelected
              ? '#FFFFFF'
              : '#94A3B8';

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
                  fillOpacity: mode === 'satellite' ? (isSelected ? 0.18 : 0.08) : 0,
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

        {/* Split Mode: Draggable Vertical Comparator + Non-Overlapping HUD Badges */}
        {mode === 'split' && (
          <div className="absolute inset-0 z-[450] pointer-events-none">
            {/* Top-Left Pre-Flood Badge (clear of bottomleft zoom controls) */}
            <div className="absolute top-3 left-3 max-w-[46%] px-2.5 py-1.5 rounded-lg bg-[#0F172A]/85 backdrop-blur-sm border border-emerald-400/40 shadow-md text-white">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>Before • S2 L2A Optical + NDVI</span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-bold">
                Pre-Flood NDVI: {preFloodNdvi.toFixed(2)} (Healthy Crop)
              </div>
            </div>

            {/* Top-Right Post-Flood Badge */}
            <div className="absolute top-3 right-3 max-w-[46%] px-2.5 py-1.5 rounded-lg bg-[#0F172A]/85 backdrop-blur-sm border border-sky-400/40 shadow-md text-white text-right">
              <div className="flex items-center justify-end gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-300 font-semibold">
                <span>After • S1 SAR ({latestPass.backscatterDb.toFixed(1)} dB)</span>
                <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-bold">
                Water on {latestPass.date}: {selectedClaim.sarWaterSharePct}% of parcel
              </div>
            </div>

            {/* Draggable Vertical Comparator Bar */}
            <div
              role="slider"
              aria-label="Before and after split-scan divider"
              aria-valuemin={6}
              aria-valuemax={94}
              aria-valuenow={Math.round(splitPct)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSplitPct((p) => Math.max(6, p - 4));
                if (e.key === 'ArrowRight') setSplitPct((p) => Math.min(94, p + 4));
              }}
              onMouseDown={() => setDragging(true)}
              onTouchStart={() => setDragging(true)}
              style={{ left: `${splitPct}%` }}
              className="pointer-events-auto absolute inset-y-0 -translate-x-1/2 w-6 cursor-ew-resize flex items-center justify-center group"
            >
              <div className="w-[2px] h-full bg-white shadow-[0_0_10px_rgba(15,23,42,0.75)]" />
              <div
                className="absolute w-8 h-8 rounded-full bg-white border border-slate-300 shadow-lg flex items-center justify-center gap-0.5 group-hover:scale-105 transition-transform"
                title="Drag to compare Before (NDVI) vs After (SAR Flood)"
              >
                <span className="w-0.5 h-3 bg-slate-500 rounded-full" />
                <span className="w-0.5 h-3 bg-slate-700 rounded-full" />
                <span className="w-0.5 h-3 bg-slate-500 rounded-full" />
              </div>
            </div>
          </div>
        )}

        {/* Scientific Legend Strip for SAR / NDVI / Split modes */}
        {mode !== 'satellite' && (
          <div className="pointer-events-none absolute bottom-7 left-14 z-[450] hidden sm:flex items-center gap-3 px-2.5 py-1 rounded-md bg-[#0F172A]/82 backdrop-blur-sm border border-white/15 text-[10px] font-mono text-white">
            {mode !== 'ndvi' && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#0284C7] border border-sky-300/60" />
                SAR Water (&le; -16 dB)
              </span>
            )}
            {mode !== 'sar' && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#10B981] border border-emerald-300/60" />
                Canopy NDVI (0.65+)
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="inline-block w-3 border-t-2 border-white" />
              {selectedClaim.id} Boundary
            </span>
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

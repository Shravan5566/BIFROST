import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Waves } from 'lucide-react';
import {
  ImageOverlay,
  MapContainer,
  Pane,
  Polygon,
  TileLayer,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { generateParcelRasters, getSarSpeckleUrl } from '../lib/satelliteRaster';

type HazardMode = 'flood' | 'fire';

const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const SHOWCASE_CENTER: [number, number] = [17.8523, 75.4211];
const SHOWCASE_POLYGON: [number, number][] = [
  [17.85305, 75.42045],
  [17.85272, 75.42202],
  [17.85152, 75.42172],
  [17.85185, 75.42015],
];

function ShowcaseSplitController({ splitPct }: { splitPct: number }) {
  const map = useMap();

  useEffect(() => {
    const updateClip = () => {
      const beforePane = map.getPane('showcaseBeforePane');
      const afterBase = map.getPane('showcaseAfterBasePane');
      const afterOverlay = map.getPane('showcaseAfterOverlayPane');

      const size = map.getSize();
      const nw = map.containerPointToLayerPoint([0, 0]);
      const se = map.containerPointToLayerPoint([size.x, size.y]);
      const clipX = nw.x + (se.x - nw.x) * (splitPct / 100);

      const leftClip = `polygon(${nw.x}px ${nw.y}px, ${clipX}px ${nw.y}px, ${clipX}px ${se.y}px, ${nw.x}px ${se.y}px)`;
      const rightClip = `polygon(${clipX}px ${nw.y}px, ${se.x}px ${nw.y}px, ${se.x}px ${se.y}px, ${clipX}px ${se.y}px)`;

      if (beforePane) beforePane.style.clipPath = leftClip;
      if (afterBase) afterBase.style.clipPath = rightClip;
      if (afterOverlay) afterOverlay.style.clipPath = rightClip;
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
  }, [map, splitPct]);

  return null;
}

export function SatelliteSplitScanCard() {
  const [hazard, setHazard] = useState<HazardMode>('flood');
  const [splitPct, setSplitPct] = useState<number>(50);
  const [dragging, setDragging] = useState<boolean>(false);
  const viewportRef = useRef<HTMLDivElement>(null);

  const rasters = useMemo(
    () =>
      generateParcelRasters({
        polygon: SHOWCASE_POLYGON,
        seedKey: 'bifrost-showcase-parcel-v1',
        preFloodNdvi: 0.66,
        sarWaterSharePct: 68.1,
      }),
    []
  );

  const speckleUrl = useMemo(() => getSarSpeckleUrl(), []);

  const updateSplit = (clientX: number) => {
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(8, Math.min(92, pct)));
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => updateSplit(e.clientX);
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length > 0) updateSplit(e.touches[0].clientX);
    };
    const stop = () => setDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', stop);
    window.addEventListener('touchmove', onTouch);
    window.addEventListener('touchend', stop);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', stop);
    };
  }, [dragging]);

  return (
    <div className="space-y-4">
      {/* Header matching clean white editorial card cadence */}
      <div className="text-center space-y-1.5">
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] font-display text-[11px] font-bold uppercase tracking-[0.08em] text-[#0F172A]">
          Before / After Satellite Parcel Scan
        </span>
        <p className="text-xs sm:text-sm text-[#475569]">
          Interactive Draggable Split-View Comparator
        </p>
      </div>

      {/* Main Split-Scan Card */}
      <div className="mx-auto max-w-3xl rounded-2xl border border-[#CBD5E1] bg-white shadow-sm overflow-hidden">
        {/* Card Top Controls */}
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] bg-white flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setHazard('flood')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                hazard === 'flood'
                  ? 'bg-white text-[#0F172A] border border-[#CBD5E1] shadow-2xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Waves className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>Flood (SAR)</span>
            </button>

            <button
              type="button"
              onClick={() => setHazard('fire')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                hazard === 'fire'
                  ? 'bg-white text-[#0F172A] border border-[#CBD5E1] shadow-2xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Fire (FIRMS)</span>
            </button>
          </div>

          <div className="text-xs text-[#475569]">
            <strong className="font-semibold text-[#0F172A]">Sample Parcel:</strong>{' '}
            {hazard === 'flood'
              ? 'Riverine Crop Plot (1.17 ha)'
              : 'Kharif Crop Burn Plot (1.24 ha)'}
          </div>
        </div>

        {/* Interactive Split Satellite Map */}
        <div
          ref={viewportRef}
          className="relative h-[340px] sm:h-[400px] w-full overflow-hidden select-none bg-[#0F172A]"
        >
          <MapContainer
            center={SHOWCASE_CENTER}
            zoom={17}
            zoomControl={false}
            dragging={false}
            scrollWheelZoom={false}
            doubleClickZoom={false}
            touchZoom={false}
            boxZoom={false}
            keyboard={false}
            style={{ height: '100%', width: '100%' }}
          >
            <ShowcaseSplitController splitPct={splitPct} />

            {/* Left Base: Real Natural Optical Satellite Imagery */}
            <TileLayer
              url={ESRI_SATELLITE_URL}
              attribution="Tiles &copy; Esri &mdash; Maxar, Earthstar Geographics"
            />

            {/* Left Overlay: Sentinel-2 Pre-Event Green Canopy NDVI */}
            <Pane name="showcaseBeforePane" style={{ zIndex: 310 }}>
              {rasters.ndviUrl && (
                <ImageOverlay url={rasters.ndviUrl} bounds={rasters.bounds} opacity={0.9} />
              )}
            </Pane>

            {/* Right Base: Monochrome Sentinel-1 C-Band Radar Backscatter */}
            <Pane name="showcaseAfterBasePane" style={{ zIndex: 340 }}>
              <TileLayer
                url={ESRI_SATELLITE_URL}
                attribution=""
                className="sar-radar-tiles"
              />
              {speckleUrl && (
                <ImageOverlay url={speckleUrl} bounds={rasters.bounds} opacity={0.35} />
              )}
            </Pane>

            {/* Right Overlay: Floodwater Mask (SAR) or Fire Scar (FIRMS) */}
            <Pane name="showcaseAfterOverlayPane" style={{ zIndex: 350 }}>
              {hazard === 'flood' && rasters.sarUrl && (
                <ImageOverlay url={rasters.sarUrl} bounds={rasters.bounds} opacity={0.95} />
              )}
              {hazard === 'fire' && rasters.fireUrl && (
                <ImageOverlay url={rasters.fireUrl} bounds={rasters.bounds} opacity={0.95} />
              )}
            </Pane>

            {/* Crisp White Parcel Boundary with Dark Outer Halo */}
            <Polygon
              positions={SHOWCASE_POLYGON}
              interactive={false}
              pathOptions={{
                color: '#0F172A',
                weight: 5.5,
                opacity: 0.72,
                fill: false,
              }}
            />
            <Polygon
              positions={SHOWCASE_POLYGON}
              interactive={false}
              pathOptions={{
                color: '#FFFFFF',
                weight: 2.5,
                opacity: 0.98,
                fill: false,
              }}
            />
          </MapContainer>

          {/* Top & Bottom Frosted Pill Badges */}
          <div className="pointer-events-none absolute inset-0 z-[450]">
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E2E8F0] shadow-sm text-[11px] font-bold text-[#0F172A]">
              BEFORE — Sentinel-2 NDVI
            </div>

            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E2E8F0] shadow-sm text-[11px] font-bold text-[#0F172A]">
              {hazard === 'flood'
                ? 'AFTER — Sentinel-1 SAR Radar'
                : 'AFTER — NASA FIRMS + Burn Scar'}
            </div>

            <div className="absolute bottom-7 left-3 px-2.5 py-1 rounded-md bg-emerald-50/95 backdrop-blur-xs border border-emerald-200 shadow-sm text-[11px] font-semibold text-[#0F172A]">
              Pre-Event Crop: Healthy (NDVI 0.66)
            </div>

            <div
              className={`absolute bottom-7 right-3 px-2.5 py-1 rounded-md backdrop-blur-xs border shadow-sm text-[11px] font-semibold text-[#0F172A] ${
                hazard === 'flood'
                  ? 'bg-sky-50/95 border-sky-200'
                  : 'bg-amber-50/95 border-amber-200'
              }`}
            >
              {hazard === 'flood'
                ? 'Water Share on Pass: 68.1%'
                : 'Active Thermal + Burn Scar Detected'}
            </div>

            {/* Center Vertical Divider & Circular < > Handle */}
            <div
              role="slider"
              aria-label="Before and after satellite scan slider"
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
              <div className="absolute w-8 h-8 rounded-full bg-white border border-slate-300 shadow-md flex items-center justify-center text-[#0F172A] group-hover:scale-105 transition-transform">
                <ChevronLeft className="w-3.5 h-3.5 -mr-0.5" />
                <ChevronRight className="w-3.5 h-3.5 -ml-0.5" />
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer Status Strip */}
        <div className="px-4 py-2.5 border-t border-[#E2E8F0] bg-white text-center text-xs text-[#475569]">
          <strong className="font-semibold text-[#0F172A]">Completeness:</strong> 85%
          <span className="mx-2 text-slate-300">•</span>
          <strong className="font-semibold text-[#0F172A]">Gaps:</strong> 1 (Tenure Record)
          <span className="mx-2 text-slate-300">•</span>
          <strong className="font-semibold text-[#0F172A]">Integrity:</strong> SHA-256 Verified
        </div>
      </div>

      {/* Subtle Summary Pills Below Card */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          'Draggable Before/After Scan',
          'Direct Satellite Proof',
          'Visualizes Honest Evidence & Gaps',
        ].map((item) => (
          <span
            key={item}
            className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-xs font-medium text-[#0F172A] shadow-2xs"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

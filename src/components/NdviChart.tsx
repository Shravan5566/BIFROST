import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CloudOff, Droplets } from 'lucide-react';
import type { EnrichedClaim } from '../context/AppContext';
import { SpotlightCard } from './ui/SpotlightCard';

interface ChartPoint {
  label: string;
  fullDate: string;
  currentNdvi: number | null;
  priorYearBaseline: number;
  cloudMasked: boolean;
  floodWindow?: boolean;
  note: string;
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 270;
const PAD = { top: 26, right: 20, bottom: 34, left: 42 };
const PLOT_W = CHART_WIDTH - PAD.left - PAD.right;
const PLOT_H = CHART_HEIGHT - PAD.top - PAD.bottom;

function buildSmoothSegments(
  points: ChartPoint[],
  xFor: (i: number) => number,
  yFor: (v: number) => number
): string[] {
  const segments: string[] = [];
  let currentPath = '';

  points.forEach((pt, idx) => {
    if (pt.currentNdvi === null) {
      if (currentPath) {
        segments.push(currentPath);
        currentPath = '';
      }
      return;
    }
    const x = xFor(idx);
    const y = yFor(pt.currentNdvi);
    if (!currentPath) {
      currentPath = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    } else {
      currentPath += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  });

  if (currentPath) segments.push(currentPath);
  return segments;
}

export function NdviChart({ claim }: { claim: EnrichedClaim }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const { points, cloudGapCount, preVal, postVal } = useMemo(() => {
    const jul = claim.ndviSeries.find((p) => p.date.startsWith('2025-07'));
    const aug1 = claim.ndviSeries.find((p) => p.date === '2025-08-05');
    const aug2 = claim.ndviSeries.find((p) => p.date === '2025-08-21');
    const sepPre = claim.ndviSeries.find((p) => p.date === '2025-09-06');
    const sepPost = claim.ndviSeries.find((p) => p.date === '2025-09-24');
    const oct = claim.ndviSeries.find((p) => p.date.startsWith('2025-10'));

    const isFlooded = !claim.isControlParcel && (sepPost?.ndvi ?? 0.25) < 0.4;

    const data: ChartPoint[] = [
      {
        label: 'Jan',
        fullDate: '2025-01-15',
        currentNdvi: 0.36,
        priorYearBaseline: 0.38,
        cloudMasked: false,
        note: 'Rabi post-harvest residue',
      },
      {
        label: 'Feb',
        fullDate: '2025-02-14',
        currentNdvi: 0.31,
        priorYearBaseline: 0.33,
        cloudMasked: false,
        note: 'Dry fallow preparation',
      },
      {
        label: 'Mar',
        fullDate: '2025-03-16',
        currentNdvi: 0.25,
        priorYearBaseline: 0.27,
        cloudMasked: false,
        note: 'Pre-summer bare soil baseline',
      },
      {
        label: 'Apr',
        fullDate: '2025-04-15',
        currentNdvi: 0.22,
        priorYearBaseline: 0.23,
        cloudMasked: false,
        note: 'Summer fallow',
      },
      {
        label: 'May',
        fullDate: '2025-05-15',
        currentNdvi: 0.24,
        priorYearBaseline: 0.25,
        cloudMasked: false,
        note: 'Pre-monsoon tillage',
      },
      {
        label: 'Jun',
        fullDate: '2025-06-18',
        currentNdvi: 0.41,
        priorYearBaseline: 0.39,
        cloudMasked: false,
        note: 'Kharif sowing & emergence',
      },
      {
        label: 'Jul 18',
        fullDate: '2025-07-18',
        currentNdvi: jul?.ndvi ?? 0.58,
        priorYearBaseline: 0.56,
        cloudMasked: false,
        note: jul?.note ?? 'Early Kharif establishment',
      },
      {
        label: 'Aug 05',
        fullDate: '2025-08-05',
        currentNdvi: aug1 ? aug1.ndvi : 0.65,
        priorYearBaseline: 0.65,
        cloudMasked: aug1 ? aug1.cloudMasked || aug1.ndvi === null : false,
        note: aug1?.note ?? 'Monsoon cloud cover masked',
      },
      {
        label: 'Aug 21',
        fullDate: '2025-08-21',
        currentNdvi: aug2 ? aug2.ndvi : 0.69,
        priorYearBaseline: 0.69,
        cloudMasked: aug2 ? aug2.cloudMasked || aug2.ndvi === null : false,
        note: aug2?.note ?? 'Dense cloud cover masked',
      },
      {
        label: 'Sep 06',
        fullDate: '2025-09-06',
        currentNdvi: sepPre?.ndvi ?? 0.67,
        priorYearBaseline: 0.68,
        cloudMasked: false,
        floodWindow: true,
        note: 'Pre-flood healthy canopy',
      },
      {
        label: 'Sep 24',
        fullDate: '2025-09-24',
        currentNdvi: sepPost?.ndvi ?? 0.23,
        priorYearBaseline: 0.65,
        cloudMasked: false,
        floodWindow: true,
        note: isFlooded
          ? 'Sina flood peak impact (inundated)'
          : 'Stable upland canopy (no inundation)',
      },
      {
        label: 'Oct 08',
        fullDate: '2025-10-08',
        currentNdvi: oct?.ndvi ?? (isFlooded ? 0.25 : 0.58),
        priorYearBaseline: 0.54,
        cloudMasked: false,
        note: isFlooded
          ? 'Post-recession silt & lodged crop'
          : 'Normal late-season maturation',
      },
      {
        label: 'Nov',
        fullDate: '2025-11-12',
        currentNdvi: isFlooded ? 0.22 : 0.44,
        priorYearBaseline: 0.45,
        cloudMasked: false,
        note: isFlooded ? 'Stagnant damaged plot' : 'Normal harvest senescence',
      },
      {
        label: 'Dec',
        fullDate: '2025-12-10',
        currentNdvi: isFlooded ? 0.21 : 0.39,
        priorYearBaseline: 0.40,
        cloudMasked: false,
        note: 'Post-Kharif baseline',
      },
    ];

    const gaps = data.filter((p) => p.cloudMasked || p.currentNdvi === null).length;
    return {
      points: data,
      cloudGapCount: gaps,
      preVal: sepPre?.ndvi ?? 0.67,
      postVal: sepPost?.ndvi ?? 0.23,
    };
  }, [claim]);

  const xFor = (idx: number) => PAD.left + (idx / (points.length - 1)) * PLOT_W;
  const yFor = (val: number) => PAD.top + (1 - Math.max(0, Math.min(1, val))) * PLOT_H;

  const priorPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(pt.priorYearBaseline).toFixed(1)}`)
    .join(' ');

  const currentSegments = buildSmoothSegments(points, xFor, yFor);

  // Cloud gap band (Aug 05 idx 7 -> Aug 21 idx 8)
  const augStartIdx = points.findIndex((p) => p.label === 'Aug 05');
  const augEndIdx = points.findIndex((p) => p.label === 'Aug 21');
  const hasAugGap = points[augStartIdx]?.cloudMasked || points[augEndIdx]?.cloudMasked;
  const augBandLeft = xFor(augStartIdx) - 18;
  const augBandRight = xFor(augEndIdx) + 18;

  // Flood window band (Sep 06 idx 9 -> Sep 24 idx 10)
  const sepPreIdx = points.findIndex((p) => p.label === 'Sep 06');
  const sepPostIdx = points.findIndex((p) => p.label === 'Sep 24');
  const floodLeft = xFor(sepPreIdx);
  const floodRight = xFor(sepPostIdx);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * CHART_WIDTH;
    const clamped = Math.max(PAD.left, Math.min(CHART_WIDTH - PAD.right, relX));
    const ratio = (clamped - PAD.left) / PLOT_W;
    const nearest = Math.round(ratio * (points.length - 1));
    setHoverIdx(Math.max(0, Math.min(points.length - 1, nearest)));
  };

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;
  const dropPct = preVal > 0 ? Math.round(((preVal - postVal) / preVal) * 100) : 0;

  return (
    <SpotlightCard className="p-5 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm text-[#0F172A]">
            Multi-Season Sentinel-2 NDVI Profile (12-Month)
          </h2>
          <p className="text-[11px] text-[#475569]">
            2025 Kharif signal vs. 2024 baseline • Flood Window (13–28 Sep) shaded
          </p>
        </div>

        {cloudGapCount > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-mono font-semibold text-[#D97706]">
            <CloudOff className="w-3.5 h-3.5" />
            Cloud Masked Gap (Shown as gap, never 0 NDVI)
          </span>
        )}
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative w-full">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          className="w-full h-auto select-none overflow-visible cursor-crosshair"
          role="img"
          aria-label="Multi-season Sentinel-2 NDVI chart"
        >
          <defs>
            <pattern
              id="cloudHatch"
              width="6"
              height="6"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="6" stroke="#F59E0B" strokeWidth="1.2" strokeOpacity="0.25" />
            </pattern>
            <linearGradient id="floodShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Ticks */}
          {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={CHART_WIDTH - PAD.right}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#E2E8F0'}
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={PAD.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#475569] font-mono text-[10px]"
                >
                  {tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Y-Axis Unit */}
          <text
            x={12}
            y={PAD.top + PLOT_H / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${PAD.top + PLOT_H / 2})`}
            className="fill-[#475569] font-mono text-[10px] font-semibold"
          >
            NDVI
          </text>

          {/* August Cloud Masked Gap Shaded Zone */}
          {hasAugGap && (
            <g>
              <rect
                x={augBandLeft}
                y={PAD.top}
                width={augBandRight - augBandLeft}
                height={PLOT_H}
                fill="url(#cloudHatch)"
                stroke="#F59E0B"
                strokeOpacity={0.35}
                strokeDasharray="3 3"
                rx={4}
              />
              <text
                x={(augBandLeft + augBandRight) / 2}
                y={PAD.top - 7}
                textAnchor="middle"
                className="fill-[#D97706] font-mono text-[9.5px] font-bold"
              >
                Cloud Gap (null)
              </text>
            </g>
          )}

          {/* Flood Window ReferenceArea (Sep 06 - Sep 24) */}
          <g>
            <rect
              x={floodLeft}
              y={PAD.top}
              width={floodRight - floodLeft}
              height={PLOT_H}
              fill="url(#floodShade)"
              stroke="#0284C7"
              strokeOpacity={0.4}
              strokeWidth={1}
              rx={3}
            />
            <text
              x={(floodLeft + floodRight) / 2}
              y={PAD.top - 7}
              textAnchor="middle"
              className="fill-[#0284C7] font-mono text-[9.5px] font-bold"
            >
              Flood (13–28 Sep)
            </text>
          </g>

          {/* Prior-Year Baseline Curve (2024) */}
          <path
            d={priorPath}
            fill="none"
            stroke="#94A3B8"
            strokeWidth={2}
            strokeDasharray="5 4"
          />

          {/* Current Season NDVI Curve (2025) - Broken across null cloud dates */}
          {currentSegments.map((d, idx) => (
            <motion.path
              key={`${claim.id}-seg-${idx}`}
              d={d}
              fill="none"
              stroke="#059669"
              strokeWidth={2.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
          ))}

          {/* Dashed visual connector guide across cloud gap (labelled, never 0) */}
          {hasAugGap && points[augStartIdx - 1]?.currentNdvi !== null && points[sepPreIdx]?.currentNdvi !== null && (
            <line
              x1={xFor(augStartIdx - 1)}
              y1={yFor(points[augStartIdx - 1].currentNdvi!)}
              x2={xFor(sepPreIdx)}
              y2={yFor(points[sepPreIdx].currentNdvi!)}
              stroke="#D97706"
              strokeWidth={1.4}
              strokeDasharray="2 4"
              strokeOpacity={0.65}
            />
          )}

          {/* Data Points & Cloud Null Markers */}
          {points.map((pt, idx) => {
            const x = xFor(idx);
            const isHovered = hoverIdx === idx;
            if (pt.currentNdvi === null) {
              return (
                <g key={pt.label}>
                  <circle
                    cx={x}
                    cy={yFor(pt.priorYearBaseline)}
                    r={isHovered ? 5 : 3.5}
                    fill="#FFFBEB"
                    stroke="#D97706"
                    strokeWidth={1.8}
                    strokeDasharray="2 2"
                  />
                </g>
              );
            }

            const y = yFor(pt.currentNdvi);
            const isDropPoint = pt.label === 'Sep 24' && !claim.isControlParcel;

            return (
              <g key={pt.label}>
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 6 : isDropPoint ? 5 : 3.5}
                  fill={isDropPoint ? '#0284C7' : '#059669'}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                {isDropPoint && dropPct > 20 && (
                  <g>
                    <rect
                      x={x - 36}
                      y={y + 10}
                      width={72}
                      height={18}
                      rx={6}
                      fill="#EFF6FF"
                      stroke="#BAE6FD"
                    />
                    <text
                      x={x}
                      y={y + 22}
                      textAnchor="middle"
                      className="fill-[#0284C7] font-mono text-[9.5px] font-bold"
                    >
                      {postVal.toFixed(2)} (-{dropPct}%)
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* X-Axis Labels */}
          {points.map((pt, idx) => {
            const x = xFor(idx);
            const isCloud = pt.cloudMasked;
            const isFlood = pt.floodWindow;
            return (
              <text
                key={`x-${pt.label}`}
                x={x}
                y={CHART_HEIGHT - 10}
                textAnchor="middle"
                className={`font-mono text-[9.5px] ${
                  isCloud
                    ? 'fill-[#D97706] font-bold'
                    : isFlood
                    ? 'fill-[#0284C7] font-bold'
                    : 'fill-[#475569]'
                }`}
              >
                {pt.label}
              </text>
            );
          })}

          {/* Hover Crosshair */}
          {hoverIdx !== null && (
            <line
              x1={xFor(hoverIdx)}
              y1={PAD.top}
              x2={xFor(hoverIdx)}
              y2={CHART_HEIGHT - PAD.bottom}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="3 3"
              strokeOpacity={0.45}
            />
          )}
        </svg>

        {/* Floating Tooltip Card */}
        {activePoint && hoverIdx !== null && (
          <div
            style={{
              left: hoverIdx > points.length / 2 ? '12px' : 'auto',
              right: hoverIdx <= points.length / 2 ? '12px' : 'auto',
            }}
            className="pointer-events-none absolute top-3 z-20 w-56 rounded-xl border border-[#E2E8F0] bg-white/95 backdrop-blur p-2.5 shadow-lg text-xs"
          >
            <div className="font-mono font-bold text-[#0F172A] flex items-center justify-between">
              <span>{activePoint.label}</span>
              <span className="text-[10px] text-[#475569]">{activePoint.fullDate}</span>
            </div>
            <div className="mt-1.5 space-y-1 font-mono text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">2025 NDVI:</span>
                {activePoint.currentNdvi === null ? (
                  <span className="font-bold text-[#D97706]">null (Cloud Gap)</span>
                ) : (
                  <span className="font-bold text-[#059669]">
                    {activePoint.currentNdvi.toFixed(2)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">2024 Baseline:</span>
                <span className="font-semibold text-[#475569]">
                  {activePoint.priorYearBaseline.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="mt-1.5 pt-1.5 border-t border-[#E2E8F0] text-[10px] text-[#475569] leading-snug">
              {activePoint.note}
            </div>
          </div>
        )}
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-[#475569]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#059669] inline-block rounded" />
            2025 Current Season
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#94A3B8] inline-block" />
            2024 Prior-Year Baseline
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#0284C7]">
            <Droplets className="w-3 h-3" />
            Flood Window
          </span>
        </div>
        <span className="text-[10px] text-[#475569]">Hover chart to inspect values</span>
      </div>

      <p className="text-[11px] text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 leading-relaxed">
        NDVI drop is a vegetation signal, not an automatic crop-loss %. Harvest also lowers NDVI;
        compare with prior year &amp; hilltop control.
      </p>
    </SpotlightCard>
  );
}

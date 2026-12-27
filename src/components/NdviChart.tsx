import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CloudOff } from 'lucide-react';
import type { NdviPoint } from '../lib/api';

interface NdviChartProps {
  series: NdviPoint[];
  eventStart?: string;
  eventEnd?: string;
  cloudGapCount?: number;
}

export function NdviChart({
  series,
  eventStart = '2025-09-13',
  eventEnd = '2025-09-28',
  cloudGapCount = 0,
}: NdviChartProps) {
  const { rows, floodStartLabel, floodEndLabel } = useMemo(() => {
    const mapped = series.map((pt) => ({
      date: pt.date,
      ndvi: pt.cloud_masked ? null : pt.ndvi,
      cloud_masked: pt.cloud_masked,
      clear_pixels: pt.clear_pixels,
      total_pixels: pt.total_pixels,
    }));

    // Find closest dates in series around eventStart and eventEnd for ReferenceArea highlighting
    const startPt =
      series.find((p) => p.date >= eventStart) ??
      (series.length > 0 ? series[series.length - 1] : undefined);
    const endCandidates = series.filter((p) => p.date <= eventEnd);
    const endPt =
      endCandidates.length > 0
        ? endCandidates[endCandidates.length - 1]
        : startPt;

    return {
      rows: mapped,
      floodStartLabel: startPt?.date,
      floodEndLabel: endPt?.date,
    };
  }, [series, eventStart, eventEnd]);

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-sm text-[#0F172A]">
            Sentinel-2 L2A NDVI Time Series
          </h3>
          <p className="text-[11px] text-[#475569]">
            Flood window ({eventStart} to {eventEnd}) shaded in cyan
          </p>
        </div>

        {cloudGapCount > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-mono font-semibold text-[#D97706]">
            <CloudOff className="w-3.5 h-3.5" />
            Cloud-masked gap (not 0) · {cloudGapCount}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#475569]">
          No Sentinel-2 NDVI scenes stored yet. Run satellite analysis to fetch live passes.
        </div>
      ) : (
        <div className="w-full h-[240px]">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={rows} margin={{ top: 12, right: 16, left: -14, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: '#475569' }}
                minTickGap={24}
              />
              <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                }}
                formatter={(value: unknown) =>
                  value === null || value === undefined
                    ? ['Cloud-masked gap (null)', 'NDVI']
                    : [Number(value).toFixed(3), 'NDVI']
                }
              />

              {floodStartLabel && floodEndLabel && (
                <ReferenceArea
                  x1={floodStartLabel}
                  x2={floodEndLabel}
                  fill="#0284C7"
                  fillOpacity={0.14}
                  stroke="#0284C7"
                  strokeOpacity={0.4}
                />
              )}

              <Line
                type="monotone"
                dataKey="ndvi"
                name="Sentinel-2 NDVI"
                stroke="#059669"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-[11px] text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
        Cloud-masked optical dates are left as broken gaps (never 0 NDVI). Harvest or crop senescence also lowers NDVI; compare against SAR flood water and hilltop controls.
      </p>
    </div>
  );
}

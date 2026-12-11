import { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CloudOff } from 'lucide-react';
import type { EnrichedClaim } from '../context/AppContext';
import { SpotlightCard } from './ui/SpotlightCard';

interface ChartRow {
  month: string;
  currentNdvi: number | null;
  priorYearBaseline: number;
}

const MONTH_TEMPLATE: { month: string; prior: number; defaultCurr: number }[] = [
  { month: 'Jan', prior: 0.42, defaultCurr: 0.40 },
  { month: 'Feb', prior: 0.36, defaultCurr: 0.35 },
  { month: 'Mar', prior: 0.28, defaultCurr: 0.27 },
  { month: 'Apr', prior: 0.22, defaultCurr: 0.23 },
  { month: 'May', prior: 0.24, defaultCurr: 0.25 },
  { month: 'Jun', prior: 0.38, defaultCurr: 0.41 },
  { month: 'Jul', prior: 0.56, defaultCurr: 0.58 },
  { month: 'Aug (W1)', prior: 0.66, defaultCurr: 0.68 },
  { month: 'Aug (W3)', prior: 0.70, defaultCurr: 0.72 },
  { month: 'Sep 06', prior: 0.68, defaultCurr: 0.67 },
  { month: 'Sep 24', prior: 0.65, defaultCurr: 0.23 },
  { month: 'Oct', prior: 0.52, defaultCurr: 0.25 },
  { month: 'Nov', prior: 0.44, defaultCurr: 0.34 },
  { month: 'Dec', prior: 0.41, defaultCurr: 0.39 },
];

export function NdviChart({ claim }: { claim: EnrichedClaim }) {
  const { rows, cloudGapCount } = useMemo(() => {
    const jul = claim.ndviSeries.find((p) => p.date.startsWith('2025-07'));
    const aug1 = claim.ndviSeries.find((p) => p.date === '2025-08-05');
    const aug2 = claim.ndviSeries.find((p) => p.date === '2025-08-21');
    const sepPre = claim.ndviSeries.find((p) => p.date === '2025-09-06');
    const sepPost = claim.ndviSeries.find((p) => p.date === '2025-09-24');
    const oct = claim.ndviSeries.find((p) => p.date.startsWith('2025-10'));

    const mapped: ChartRow[] = MONTH_TEMPLATE.map((m) => {
      let val: number | null = m.defaultCurr;
      if (m.month === 'Jul' && jul) val = jul.ndvi;
      if (m.month === 'Aug (W1)' && aug1) val = aug1.ndvi;
      if (m.month === 'Aug (W3)' && aug2) val = aug2.ndvi;
      if (m.month === 'Sep 06' && sepPre) val = sepPre.ndvi;
      if (m.month === 'Sep 24' && sepPost) val = sepPost.ndvi;
      if (m.month === 'Oct' && oct) val = oct.ndvi;

      return {
        month: m.month,
        currentNdvi: val,
        priorYearBaseline: m.prior,
      };
    });

    const gaps = claim.ndviSeries.filter((p) => p.cloudMasked || p.ndvi === null).length;
    return { rows: mapped, cloudGapCount: gaps };
  }, [claim]);

  return (
    <SpotlightCard className="p-5 space-y-3">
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

      <div className="h-[245px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 10, fill: '#475569' }}
              interval={1}
            />
            <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: '#475569' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderRadius: '0.75rem',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />

            <ReferenceArea
              x1="Sep 06"
              x2="Sep 24"
              fill="#0284C7"
              fillOpacity={0.12}
              stroke="#0284C7"
              strokeOpacity={0.35}
              label={{
                value: 'Flood Window (13–28 Sep)',
                position: 'insideTop',
                fill: '#0284C7',
                fontSize: 10,
                fontWeight: 600,
              }}
            />

            <Line
              name="Prior-Year Baseline (2024)"
              type="monotone"
              dataKey="priorYearBaseline"
              stroke="#94A3B8"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
            />

            <Line
              name="Current Season NDVI (2025)"
              type="monotone"
              dataKey="currentNdvi"
              stroke="#059669"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#059669', strokeWidth: 1.5, stroke: '#FFFFFF' }}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="text-[11px] text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 leading-relaxed">
        NDVI drop is a vegetation signal, not an automatic crop-loss %. Harvest also lowers NDVI;
        compare with prior year &amp; hilltop control.
      </p>
    </SpotlightCard>
  );
}

import { useState } from 'react';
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
import {
  BASELINE_BENCHMARK_LABEL,
  BASELINE_COMPARISON,
  VILLAGE_MULTISEASON_HISTORY,
} from '../data/syntheticSolapur';

export function RegionalInsightsSection({
  liveAvgCompleteness,
}: {
  liveAvgCompleteness: number;
}) {
  const [regionId, setRegionId] = useState<string>(VILLAGE_MULTISEASON_HISTORY[0].id);

  const selectedRegion =
    VILLAGE_MULTISEASON_HISTORY.find((r) => r.id === regionId) ?? VILLAGE_MULTISEASON_HISTORY[0];

  return (
    <div className="space-y-6">
      {/* Task 2: Manual Baseline vs. BIFROST Benchmark */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Manual Baseline vs. BIFROST Benchmark
            </h2>
            <p className="text-xs text-[#475569]">{BASELINE_BENCHMARK_LABEL}</p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-[#F8FAFC] border border-slate-200 text-[#0F172A] font-semibold">
            Live Cohort Avg: {liveAvgCompleteness}%
          </span>
        </div>

        {/* Horizontal Progress Bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-slate-200 bg-[#F8FAFC] space-y-3">
            <div className="font-mono text-[11px] font-semibold uppercase text-[#475569]">
              Average Evidence Completeness (%)
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#475569]">Manual Paper-Only Baseline</span>
                  <span className="font-mono font-bold text-[#0F172A]">42%</span>
                </div>
                <div className="h-2.5 rounded bg-slate-200 overflow-hidden">
                  <div className="h-full bg-slate-500" style={{ width: '42%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-[#059669]">
                    BIFROST Assisted Reconstruction (Live Cohort Avg)
                  </span>
                  <span className="font-mono font-bold text-[#059669]">
                    {liveAvgCompleteness}%
                  </span>
                </div>
                <div className="h-2.5 rounded bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-[#059669] transition-all duration-300"
                    style={{ width: `${liveAvgCompleteness}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 bg-[#F8FAFC] space-y-3">
            <div className="font-mono text-[11px] font-semibold uppercase text-[#475569]">
              Median Claim Preparation Time
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#475569]">Manual Paper &amp; Field Chase</span>
                  <span className="font-mono font-bold text-[#0F172A]">14–21 days</span>
                </div>
                <div className="h-2.5 rounded bg-slate-200 overflow-hidden">
                  <div className="h-full bg-slate-500" style={{ width: '92%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-[#0284C7]">
                    BIFROST Guided Satellite + Witness Assembly
                  </span>
                  <span className="font-mono font-bold text-[#0284C7]">~18 minutes</span>
                </div>
                <div className="h-2.5 rounded bg-slate-200 overflow-hidden">
                  <div className="h-full bg-[#0284C7]" style={{ width: '12%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 font-mono text-[10px] uppercase text-[#475569]">
                <th className="py-2.5 px-3">Metric</th>
                <th className="py-2.5 px-3">Manual Paperwork Baseline</th>
                <th className="py-2.5 px-3">BIFROST Assisted Reconstruction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {BASELINE_COMPARISON.map((row) => (
                <tr key={row.id}>
                  <td className="py-3 px-3 font-semibold text-[#0F172A]">{row.metric}</td>
                  <td className="py-3 px-3 text-[#475569]">{row.manualBaseline}</td>
                  <td className="py-3 px-3 font-semibold text-[#059669]">
                    {row.id === 'completeness'
                      ? `${liveAvgCompleteness}% live cohort average (satellite + witness convergence)`
                      : row.bifrostAssisted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Task 3: Village-Wide Multi-Season Crop History Chart */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Village-Wide Multi-Season Crop History (2023–2025)
            </h2>
            <p className="text-xs text-[#475569]">
              Compares entire village&apos;s 3-year Kharif/Rabi NDVI baseline against the disaster
              window to separate real flood/fire shocks from normal seasonal harvest.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Select sample regional village cohort"
              value={selectedRegion.id}
              onChange={(e) => setRegionId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
            >
              {VILLAGE_MULTISEASON_HISTORY.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {reg.label}
                </option>
              ))}
            </select>

            <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-sky-50 border border-sky-200 text-[#0284C7] font-semibold">
              {selectedRegion.windowLabel}
            </span>
          </div>
        </div>

        <div className="text-[11px] font-mono text-[#475569]">
          Hazard Mode: <strong className="text-[#0F172A]">{selectedRegion.hazard}</strong> •
          Sensors: {selectedRegion.sensorSource} • Cloud-masked monsoon dates plotted as explicit{' '}
          <span className="text-[#D97706] font-semibold">null</span> gaps
        </div>

        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={selectedRegion.series}
              margin={{ top: 14, right: 16, left: -12, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11, fill: '#475569' }}
                stroke="#CBD5E1"
              />
              <YAxis
                domain={[0, 1]}
                ticks={[0, 0.25, 0.5, 0.75, 1]}
                tick={{ fontSize: 11, fill: '#475569' }}
                stroke="#CBD5E1"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceArea
                x1={selectedRegion.windowStartLabel}
                x2={selectedRegion.windowEndLabel}
                fill="#0284C7"
                fillOpacity={0.12}
                stroke="#0284C7"
                strokeOpacity={0.35}
                strokeDasharray="3 3"
              />
              <Line
                type="monotone"
                dataKey="y2023_24"
                name="2023–24 Baseline"
                stroke="#94A3B8"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={{ r: 2.5 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="y2024_25"
                name="2024–25 Baseline"
                stroke="#059669"
                strokeWidth={2}
                dot={{ r: 3 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="y2025_26"
                name={`2025–26 Disaster Year (${selectedRegion.hazard})`}
                stroke="#DC2626"
                strokeWidth={2.75}
                dot={{ r: 4 }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

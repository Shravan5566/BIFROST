import { BarChart3, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function MetricsModal() {
  const { metricsOpen, setMetricsOpen } = useApp();

  if (!metricsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="h-1 w-full bifrost-spectral-bar" />

        <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0284C7]" />
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Baseline Metrics &amp; Methodology
              </h2>
              <p className="text-xs font-mono text-[#475569]">
                Pilot Synthetic Benchmark (n=5 synthetic claims, Solapur Demo — witness waiting time excluded)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMetricsOpen(false)}
            aria-label="Close metrics modal"
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Side-by-side comparison cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
              <div className="font-mono text-[11px] font-bold uppercase text-[#0284C7]">
                Evidence Completeness
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#475569]">Paper-Only Baseline</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-[#D97706]">
                    35%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-emerald-200">
                  <div className="text-[11px] text-[#475569]">BIFROST Draft File</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-[#059669]">
                    85%
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[#475569]">
                Reconstructed from Sentinel-1/2 + village witness attestations without requiring paper title.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
              <div className="font-mono text-[11px] font-bold uppercase text-[#059669]">
                Draft Preparation Time
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#475569]">Manual Panchnama</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-[#475569]">
                    45–90 min
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-emerald-200">
                  <div className="text-[11px] text-[#475569]">BIFROST Guided</div>
                  <div className="mt-1 font-display text-xl font-extrabold text-[#059669]">
                    ~6 min
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[#475569]">
                Excludes async witness waiting time; covers parcel draw, satellite attach &amp; PDF seal.
              </p>
            </div>
          </div>

          {/* Control Validation Table */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#059669]" />
              Control &amp; Edge-Case Validation Table
            </h3>

            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-mono text-[11px] text-[#475569]">
                    <th className="py-2.5 px-3.5">Test Case</th>
                    <th className="py-2.5 px-3.5">Expected Behavior</th>
                    <th className="py-2.5 px-3.5">Observed Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  <tr>
                    <td className="py-2.5 px-3.5 font-semibold text-[#0F172A]">
                      Flooded Parcel (CLM-009)
                    </td>
                    <td className="py-2.5 px-3.5 text-[#475569]">Sentinel-1 SAR water detection</td>
                    <td className="py-2.5 px-3.5 font-mono font-semibold text-[#0284C7]">
                      74% water on 24 Sep pass
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3.5 font-semibold text-[#0F172A]">
                      Hilltop Control (CLM-044)
                    </td>
                    <td className="py-2.5 px-3.5 text-[#475569]">Zero false-positive flood signal</td>
                    <td className="py-2.5 px-3.5 font-mono font-semibold text-[#059669]">
                      0% water, stable NDVI
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3.5 font-semibold text-[#0F172A]">
                      August Cloud Gap
                    </td>
                    <td className="py-2.5 px-3.5 text-[#475569]">Honest optical gap, never 0</td>
                    <td className="py-2.5 px-3.5 font-mono font-semibold text-[#D97706]">
                      null (Gap rendered)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3.5 font-semibold text-[#0F172A]">
                      Expired / Reused Invite
                    </td>
                    <td className="py-2.5 px-3.5 text-[#475569]">Single-use token lockout</td>
                    <td className="py-2.5 px-3.5 font-mono font-semibold text-[#DC2626]">
                      Blocked (&quot;Already Used&quot;)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3.5 font-semibold text-[#0F172A]">
                      Single-Row DB Edit
                    </td>
                    <td className="py-2.5 px-3.5 text-[#475569]">Cryptographic tamper detection</td>
                    <td className="py-2.5 px-3.5 font-mono font-semibold text-[#DC2626] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                      Caught at Row #2
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

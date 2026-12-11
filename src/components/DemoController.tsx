import { useState } from 'react';
import { ArrowRight, CheckCircle2, PlayCircle, X } from 'lucide-react';
import { useApp, type AppRoute } from '../context/AppContext';

interface DemoStep {
  title: string;
  claimId: string;
  route: AppRoute;
  summary: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    title: '1. Complete Ready Dossier (CLM-014)',
    claimId: 'CLM-014',
    route: 'workbench',
    summary:
      '1.12 ha Soybean parcel along Sina River: 81% SAR inundation on Sep 24 pass, crisp NDVI drop (0.72 → 0.19), and full attestations (100% Ready).',
  },
  {
    title: '2. Tenant Missing Paperwork (CLM-009)',
    claimId: 'CLM-009',
    route: 'workbench',
    summary:
      'Tenant cultivator missing formal lease paper (85% Ready), with 74% SAR water share and 2 cloud-masked August optical dates handled transparently.',
  },
  {
    title: '3. Geometric Overlap Guardrail (CLM-040)',
    claimId: 'CLM-040',
    route: 'workbench',
    summary:
      '24% parcel boundary overlap triggers a hard blocking flag — preventing auto-promotion to Ready even when SAR water is 72%.',
  },
  {
    title: '4. Control Hilltop Parcel (CLM-044)',
    claimId: 'CLM-044',
    route: 'queues',
    summary:
      '0% SAR floodwater and stable NDVI (0.60 → 0.59) proves BIFROST avoids false positives on unaffected upland plots.',
  },
  {
    title: '5. Live SHA-256 Tamper Detection (QR Verify)',
    claimId: 'CLM-014',
    route: 'verify',
    summary:
      'Inspect the browser-computed SHA-256 hash chain, simulate a row tamper, and watch verifyChain() pinpoint the exact broken block.',
  },
];

export function DemoController() {
  const { demoOpen, setDemoOpen, setSelectedClaimId, setActiveRoute } = useApp();
  const [stepIdx, setStepIdx] = useState(0);

  if (!demoOpen) return null;

  const current = DEMO_STEPS[stepIdx];

  const handleJump = (idx: number) => {
    const target = DEMO_STEPS[idx];
    setStepIdx(idx);
    setSelectedClaimId(target.claimId);
    setActiveRoute(target.route);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl overflow-hidden">
        <div className="h-1 w-full bifrost-spectral-bar" />
        <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-[#059669]" />
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Guided Showup Demo Controller
              </h2>
              <p className="text-xs text-[#475569]">
                INCURSION 2027 • FH-3 Solapur Sina River Walkthrough
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDemoOpen(false)}
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            aria-label="Close demo controller"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {DEMO_STEPS.map((step, idx) => {
            const active = idx === stepIdx;
            return (
              <button
                key={step.title}
                type="button"
                onClick={() => handleJump(idx)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'border-[#0284C7] bg-sky-50/50 shadow-sm'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[#0F172A] flex items-center gap-2">
                    {active && <CheckCircle2 className="w-4 h-4 text-[#059669]" />}
                    {step.title}
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-[#475569]">
                    {step.claimId}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">{step.summary}</p>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
          <span className="text-xs font-mono text-[#475569]">
            Step {stepIdx + 1} of {DEMO_STEPS.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleJump(stepIdx)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              Open {current.claimId}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = (stepIdx + 1) % DEMO_STEPS.length;
                handleJump(next);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

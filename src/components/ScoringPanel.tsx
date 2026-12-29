import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Sliders } from 'lucide-react';
import { useApp, type EnrichedClaim } from '../context/AppContext';
import {
  DEFAULT_WEIGHTS,
  EVIDENCE_LABELS,
  type EvidenceKey,
  type EvidenceState,
} from '../lib/scoring';
import { SpotlightCard } from './ui/SpotlightCard';
import { BandBadge } from './StatusBadge';

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ScoringPanel({ claim }: { claim: EnrichedClaim }) {
  const { customWeights, setCustomWeights, resetWeights, updateEvidence, language } = useApp();
  const [tunerOpen, setTunerOpen] = useState(false);

  useEffect(() => {
    const onOpenTuner = (e: Event) => {
      const detail = (e as CustomEvent<{ open: boolean }>).detail;
      setTunerOpen(detail?.open ?? true);
    };
    window.addEventListener('bifrost:open-tuner', onOpenTuner);
    return () => window.removeEventListener('bifrost:open-tuner', onOpenTuner);
  }, []);

  const { score, band, blocked, breakdown, rawWeightedSum, maxApplicableWeight } =
    claim.scoreResult;
  const strokeDashoffset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;

  const cycleState = (current: EvidenceState): EvidenceState => {
    if (current === 'present') return 'partial';
    if (current === 'partial') return 'missing';
    if (current === 'missing') return 'present';
    return 'present';
  };

  return (
    <SpotlightCard className="p-5 space-y-4">
      {/* Header + Circular Ring */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative w-24 h-24 shrink-0">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
              <defs>
                <linearGradient id="scoreRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#059669" />
                  <stop offset="52%" stopColor="#0284C7" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <circle
                cx="48"
                cy="48"
                r={RADIUS}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r={RADIUS}
                fill="none"
                stroke="url(#scoreRingGrad)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-xl font-extrabold text-[#0F172A]">
                {score}%
              </span>
              <span className="font-mono text-[9px] text-[#475569]">
                {rawWeightedSum}/{maxApplicableWeight}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
              Rules-Based Completeness
            </div>
            <BandBadge band={band} blocked={blocked} />
            <p className="text-[11px] text-[#475569]">
              Click any status pill below to update evidence &amp; log to SHA-256.
            </p>
          </div>
        </div>
      </div>

      {/* 7-Row Evidence Checklist */}
      <div className="space-y-2">
        {breakdown.map((item) => {
          const pillStyle =
            item.state === 'present'
              ? 'bg-emerald-50 text-[#059669] border-emerald-200'
              : item.state === 'partial'
              ? 'bg-amber-50 text-[#D97706] border-amber-200'
              : item.state === 'missing'
              ? 'bg-red-50 text-[#DC2626] border-red-200'
              : 'bg-slate-100 text-[#475569] border-slate-200';

          return (
            <div
              key={item.key}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2 text-xs"
            >
              <span className="font-medium text-[#0F172A] truncate">
                {EVIDENCE_LABELS[item.key][language]}
              </span>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[11px] text-[#475569]">
                  {item.contribution}/{item.weight}
                </span>
                <button
                  type="button"
                  onClick={() => updateEvidence(claim.id, item.key, cycleState(item.state))}
                  className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-semibold capitalize transition-colors ${pillStyle}`}
                  title="Click to cycle Present / Partial / Missing"
                >
                  {item.state}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expandable Officer Weight Tuner */}
      <div className="border-t border-[#E2E8F0] pt-3">
        <button
          type="button"
          onClick={() => setTunerOpen((prev) => !prev)}
          className="w-full flex items-center justify-between text-xs font-semibold text-[#0F172A] hover:text-[#0284C7] transition-colors"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#0284C7]" />
            Officer Weight Tuner (Transparent Rules, No ML)
          </span>
          {tunerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {tunerOpen && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#475569]">
                Drag any slider to recalculate score &amp; band in real time:
              </span>
              <button
                type="button"
                onClick={resetWeights}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div className="space-y-2.5">
              {(Object.keys(DEFAULT_WEIGHTS) as EvidenceKey[]).map((key) => (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#0F172A] font-medium">
                      {EVIDENCE_LABELS[key].en}
                    </span>
                    <span className="font-mono font-bold text-[#0F172A]">
                      {customWeights[key]} pts
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={customWeights[key]}
                    onChange={(e) =>
                      setCustomWeights((prev) => ({
                        ...prev,
                        [key]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#0284C7] cursor-pointer h-1.5"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}

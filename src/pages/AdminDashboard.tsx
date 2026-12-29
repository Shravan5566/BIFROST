import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_WEIGHTS, EVIDENCE_LABELS, type EvidenceKey } from '../lib/scoring';
import { RegionalInsightsSection } from '../components/RegionalInsightsSection';

interface EventEntry {
  id: string;
  type: 'Flood' | 'Fire';
  title: string;
  district: string;
  startDate: string;
  endDate: string;
  status: string;
}

export function AdminDashboard() {
  const {
    currentUser,
    claims,
    selectedClaimId,
    setSelectedClaimId,
    setActiveRoute,
    customWeights,
    setCustomWeights,
    resetWeights,
    ledgers,
    verifications,
    appendLedgerEvent,
  } = useApp();

  const [events, setEvents] = useState<EventEntry[]>([
    {
      id: 'EVT-2025-SOL',
      type: 'Flood',
      title: 'Solapur Sina River Floods',
      district: 'Mohol, Madha & South Solapur',
      startDate: '2025-09-13',
      endDate: '2025-09-28',
      status: 'Active',
    },
  ]);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [draftType, setDraftType] = useState<'Flood' | 'Fire'>('Flood');
  const [draftTitle, setDraftTitle] = useState('Barshi Sina Tributary Flash Flood');
  const [draftDistrict, setDraftDistrict] = useState('Barshi & Madha Talukas');
  const [draftStart, setDraftStart] = useState('2025-10-02');
  const [draftEnd, setDraftEnd] = useState('2025-10-09');

  const [policyNotice, setPolicyNotice] = useState<string | null>(null);

  // Live cohort completeness average
  const liveAvgCompleteness = useMemo(() => {
    if (claims.length === 0) return 0;
    const sum = claims.reduce((acc, c) => acc + c.scoreResult.score, 0);
    return Math.round(sum / claims.length);
  }, [claims]);

  // System ledger stats across all claims
  const ledgerStats = useMemo(() => {
    let totalBlocks = 0;
    let verifiedClaims = 0;
    let tamperedClaims = 0;

    for (const c of claims) {
      const chain = ledgers[c.id] ?? [];
      totalBlocks += chain.length;
      const check = verifications[c.id];
      if (check && !check.valid) tamperedClaims += 1;
      else verifiedClaims += 1;
    }

    return { totalBlocks, verifiedClaims, tamperedClaims };
  }, [claims, ledgers, verifications]);

  const totalPolicyWeight = Object.values(customWeights).reduce((a, b) => a + b, 0);

  const handleDeclareEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: EventEntry = {
      id: `EVT-${Date.now().toString().slice(-4)}`,
      type: draftType,
      title: draftTitle.trim(),
      district: draftDistrict.trim(),
      startDate: draftStart,
      endDate: draftEnd,
      status: 'Declared',
    };
    setEvents((prev) => [entry, ...prev]);
    await appendLedgerEvent(selectedClaimId || 'CLM-009', {
      eventType: 'DISASTER_EVENT_CREATED',
      actor: currentUser?.designation ?? 'District Disaster Admin',
      summary: `Declared ${entry.type} event '${entry.title}' (${entry.startDate} to ${entry.endDate}) across ${entry.district}`,
      metadata: {
        eventId: entry.id,
        type: entry.type,
        district: entry.district,
      },
    });
    setEventModalOpen(false);
    setPolicyNotice(`Declared disaster event '${entry.title}' and logged to SHA-256 ledger.`);
  };

  const handleCommitPolicyWeights = async () => {
    await appendLedgerEvent(selectedClaimId || 'CLM-009', {
      eventType: 'POLICY_WEIGHTS_UPDATED',
      actor: currentUser?.designation ?? 'District Disaster Admin',
      summary: `Updated district rule weights (Total: ${totalPolicyWeight} pts)`,
      metadata: { weights: customWeights },
    });
    setPolicyNotice('District rule weights committed to claims scoring & SHA-256 ledger.');
  };

  const handleResetPolicyWeights = async () => {
    resetWeights();
    await appendLedgerEvent(selectedClaimId || 'CLM-009', {
      eventType: 'POLICY_WEIGHTS_UPDATED',
      actor: currentUser?.designation ?? 'District Disaster Admin',
      summary: 'Reset district scoring weights to FH-3 defaults (100 pts)',
      metadata: { weights: DEFAULT_WEIGHTS },
    });
    setPolicyNotice('Rule weights restored to FH-3 defaults (100 pts) and logged.');
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7]">
            District Disaster Admin • {currentUser?.region ?? 'Solapur District'}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
            District Governance &amp; Impact Console
          </h1>
          <p className="text-xs text-[#475569]">
            Solapur Sina River Flood Event ({claims.length} parcels tracked). Admin review is
            read-only on individual Authorised Officer claim decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveRoute('queues')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:bg-white transition-colors"
          >
            Inspect Officer Queues
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('farmer')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:bg-white transition-colors"
          >
            Inspect Farmer Portal
          </button>
        </div>
      </div>

      {/* Role Separation Notice */}
      <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 flex items-center gap-2.5 text-xs text-[#0F172A]">
        <Lock className="w-4 h-4 text-[#D97706] shrink-0" />
        <span>
          <strong>Separation of Duties Active:</strong> District Admin manages events, baseline
          audits, and district rule weights. Formal claim decisions remain restricted to the{' '}
          <strong>Authorised Officer</strong> role.
        </span>
      </div>

      <RegionalInsightsSection liveAvgCompleteness={liveAvgCompleteness} />

      {/* 3. Disaster Event Registry & District Rule Weights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Disaster Event Registry */}
        <section className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Disaster Event Registry
              </h2>
              <p className="text-xs text-[#475569]">
                Declared Solapur flood/fire windows synced to the ledger.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEventModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Declare New Disaster Event</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-lg border border-slate-200 bg-[#F8FAFC] flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284C7]">
                      {ev.type.toUpperCase()}
                    </span>
                    <span className="font-mono text-[11px] text-[#475569]">{ev.id}</span>
                  </div>
                  <div className="font-display text-sm font-bold text-[#0F172A]">
                    {ev.title}
                  </div>
                  <div className="text-xs text-[#475569] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#475569]" />
                    <span>
                      {ev.startDate} to {ev.endDate} • {ev.district}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#059669] shrink-0">
                  {ev.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* District Rule Weights */}
        <section className="lg:col-span-6 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#0284C7]" />
                <span>District Deterministic Rule Weights</span>
              </h2>
              <p className="text-xs text-[#475569]">
                Transparent district policy weights (Total active: {totalPolicyWeight} pts).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleResetPolicyWeights()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {(Object.keys(DEFAULT_WEIGHTS) as EvidenceKey[]).map((key) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F172A]">{EVIDENCE_LABELS[key].en}</span>
                  <span className="font-mono font-bold text-[#0F172A]">
                    {customWeights[key]} pts
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={customWeights[key]}
                  onChange={(e) => {
                    setCustomWeights((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value),
                    }));
                    setPolicyNotice(null);
                  }}
                  className="w-full accent-[#0284C7] h-1.5 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleCommitPolicyWeights()}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
            >
              Apply Policy Weights &amp; Log to Ledger
            </button>
          </div>

          {policyNotice && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#059669] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{policyNotice}</span>
            </div>
          )}
        </section>
      </div>

      {/* 4. System Integrity Overview */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#0F172A] flex items-center gap-2">
              {ledgerStats.tamperedClaims === 0 ? (
                <ShieldCheck className="w-5 h-5 text-[#059669]" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
              )}
              <span>System Cryptographic Integrity Overview</span>
            </h2>
            <p className="text-xs text-[#475569]">
              <strong>{ledgerStats.totalBlocks}</strong> total SHA-256 ledger blocks across{' '}
              <strong>{claims.length}</strong> claims ({ledgerStats.verifiedClaims} intact,{' '}
              {ledgerStats.tamperedClaims} tamper alerts).
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedClaimId('CLM-009');
              setActiveRoute('verify');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
          >
            <span>Inspect /verify/CLM-009</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Declare New Disaster Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Declare New Disaster Event
              </h2>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="p-1 rounded text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDeclareEvent} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Hazard Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Flood', 'Fire'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDraftType(t)}
                      className={`py-2 rounded-lg border text-xs font-semibold ${
                        draftType === t
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F8FAFC] text-[#475569] border-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Talukas / Sub-District Area
                </label>
                <input
                  type="text"
                  required
                  value={draftDistrict}
                  onChange={(e) => setDraftDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={draftStart}
                    onChange={(e) => setDraftStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={draftEnd}
                    onChange={(e) => setDraftEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Declare Event &amp; Log to SHA-256 Ledger
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileWarning,
  Info,
  Plus,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useApp, type EnrichedClaim } from '../context/AppContext';
import { EVIDENCE_LABELS } from '../lib/scoring';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { CountUp } from '../components/ui/CountUp';
import { BandBadge } from '../components/StatusBadge';

type QueueTab = 'review' | 'field_help' | 'flagged';
type QuickChip = 'all' | 'tenants' | 'flooded' | 'control' | 'blocking';

interface DisasterEventMeta {
  type: 'Flood' | 'Fire';
  title: string;
  startDate: string;
  endDate: string;
  location: string;
}

function getMainGapLabel(claim: EnrichedClaim): string {
  if (claim.scoreResult.blocked) {
    if (claim.blockingFlags.includes('overlapping_parcel')) {
      return `${claim.overlapPct ?? 15}% Parcel Overlap`;
    }
    if (claim.blockingFlags.includes('contradicting_attestations')) {
      return 'Contradicting Witness';
    }
  }
  if (claim.isControlParcel) {
    return 'Hilltop Control (0% SAR)';
  }
  const missing = claim.scoreResult.breakdown.find((b) => b.state === 'missing');
  if (missing) {
    return `Missing: ${EVIDENCE_LABELS[missing.key].en}`;
  }
  const partial = claim.scoreResult.breakdown.find((b) => b.state === 'partial');
  if (partial) {
    return `Partial: ${EVIDENCE_LABELS[partial.key].en}`;
  }
  return 'All Evidence Verified';
}

export function Dashboard() {
  const {
    claims,
    selectedClaimId,
    setSelectedClaimId,
    setActiveRoute,
    appendLedgerEvent,
  } = useApp();

  const [activeTab, setActiveTab] = useState<QueueTab>('review');
  const [chip, setChip] = useState<QuickChip>('all');
  const [query, setQuery] = useState('');

  const [eventMeta, setEventMeta] = useState<DisasterEventMeta>({
    type: 'Flood',
    title: 'Solapur Sina River Floods',
    startDate: '2025-09-13',
    endDate: '2025-09-28',
    location: 'Solapur District, Maharashtra',
  });
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [draftType, setDraftType] = useState<'Flood' | 'Fire'>('Flood');
  const [draftLocation, setDraftLocation] = useState('Madha & Mohol Talukas, Solapur');
  const [draftStart, setDraftStart] = useState('2025-09-13');
  const [draftEnd, setDraftEnd] = useState('2025-09-28');

  // Dynamic KPIs from live state
  const totalClaims = claims.length;
  const readyCount = claims.filter(
    (c) => c.scoreResult.band === 'READY FOR OFFICER REVIEW'
  ).length;
  const moreEvidenceCount = claims.filter(
    (c) => c.scoreResult.band === 'NEEDS MORE EVIDENCE'
  ).length;
  const fieldHelpCount = claims.filter(
    (c) => c.scoreResult.band === 'NEEDS FIELD HELP'
  ).length;

  const filteredClaims = useMemo(() => {
    const q = query.trim().toLowerCase();

    let list = claims.filter((c) => {
      // Quick filter chip
      if (chip === 'tenants' && c.tenureType === 'Registered 7/12') return false;
      if (chip === 'flooded' && c.sarWaterSharePct < 50) return false;
      if (chip === 'control' && !c.isControlParcel) return false;
      if (chip === 'blocking' && !c.scoreResult.blocked) return false;

      // Text search
      if (q) {
        const hit =
          c.id.toLowerCase().includes(q) ||
          c.claimantLabel.toLowerCase().includes(q) ||
          c.village.toLowerCase().includes(q) ||
          c.crop.toLowerCase().includes(q) ||
          c.tenureType.toLowerCase().includes(q);
        if (!hit) return false;
      }

      // Queue tab filter
      if (activeTab === 'field_help') {
        return c.scoreResult.score < 40 || c.evidence.parcel === 'missing';
      }
      if (activeTab === 'flagged') {
        return c.scoreResult.blocked || (c.overlapPct ?? 0) > 10;
      }
      return true;
    });

    if (activeTab === 'review') {
      list = [...list].sort((a, b) => b.scoreResult.score - a.scoreResult.score);
    } else if (activeTab === 'field_help') {
      list = [...list].sort((a, b) => b.waitingDays - a.waitingDays);
    } else {
      list = [...list].sort((a, b) => (b.overlapPct ?? 0) - (a.overlapPct ?? 0));
    }

    return list;
  }, [claims, activeTab, chip, query]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextTitle = `${draftLocation.split(',')[0].trim()} ${draftType} Event`;
    setEventMeta({
      type: draftType,
      title: nextTitle,
      startDate: draftStart,
      endDate: draftEnd,
      location: draftLocation,
    });
    await appendLedgerEvent(selectedClaimId, {
      eventType: 'DISASTER_EVENT_CREATED',
      actor: 'District Officer Desk',
      summary: `Opened ${draftType} event '${nextTitle}' (${draftStart} to ${draftEnd}) in ${draftLocation}`,
      metadata: {
        type: draftType,
        startDate: draftStart,
        endDate: draftEnd,
        location: draftLocation,
      },
    });
    setEventModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. Active Event Header Bar */}
      <SpotlightCard className="p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 text-[#0284C7] border border-sky-200">
                <Calendar className="w-3 h-3" />
                ACTIVE EVENT • {eventMeta.type.toUpperCase()}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]">
                Synthetic Demo Data
              </span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">
              {eventMeta.title} • {eventMeta.startDate === '2025-09-13' && eventMeta.endDate === '2025-09-28' ? '13–28 Sep 2025' : `${eventMeta.startDate} – ${eventMeta.endDate}`} • Synthetic Village Dataset
            </h1>
            <p className="text-xs text-[#475569]">{eventMeta.location}</p>
          </div>

          <button
            type="button"
            onClick={() => setEventModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Disaster Event</span>
          </button>
        </div>
      </SpotlightCard>

      {/* 2. Four Animated KPI SpotlightCard Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="overflow-hidden">
          <div className="h-[3px] w-full bg-[#0F172A]" />
          <div className="p-5">
            <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#475569]">
              <span>TOTAL CLAIMS</span>
              <ClipboardList className="w-4 h-4 text-[#0F172A]" />
            </div>
            <div className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">
              <CountUp to={totalClaims} />
            </div>
            <p className="mt-1 text-xs text-[#475569]">Solapur Sina synthetic cohort</p>
          </div>
        </SpotlightCard>

        <SpotlightCard className="overflow-hidden">
          <div className="h-[3px] w-full bg-[#059669]" />
          <div className="p-5">
            <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#059669]">
              <span>READY FOR OFFICER REVIEW</span>
              <CheckCircle2 className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">
              <CountUp to={readyCount} />
            </div>
            <p className="mt-1 text-xs text-[#475569]">Score ≥ 75% &amp; zero blocking flags</p>
          </div>
        </SpotlightCard>

        <SpotlightCard className="overflow-hidden">
          <div className="h-[3px] w-full bg-[#D97706]" />
          <div className="p-5">
            <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#D97706]">
              <span>NEEDS MORE EVIDENCE</span>
              <FileWarning className="w-4 h-4 text-[#D97706]" />
            </div>
            <div className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">
              <CountUp to={moreEvidenceCount} />
            </div>
            <p className="mt-1 text-xs text-[#475569]">40–74% or held by overlap/dispute</p>
          </div>
        </SpotlightCard>

        <SpotlightCard className="overflow-hidden">
          <div className="h-[3px] w-full bg-[#0284C7]" />
          <div className="p-5">
            <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#0284C7]">
              <span>NEEDS FIELD HELP</span>
              <Compass className="w-4 h-4 text-[#0284C7]" />
            </div>
            <div className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">
              <CountUp to={fieldHelpCount} />
            </div>
            <p className="mt-1 text-xs text-[#475569]">&lt; 40% • Prioritized by wait days</p>
          </div>
        </SpotlightCard>
      </section>

      {/* 3. Fairness-First Dual-Queue Workspace */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Animated Segmented Tab Bar */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            {(
              [
                { id: 'review', label: 'Review Queue (Ranked by Completeness)' },
                { id: 'field_help', label: 'Field-Help Queue (Longest Waiting)' },
                { id: 'flagged', label: 'Flagged / Overlap Alerts' },
              ] as { id: QueueTab; label: string }[]
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    isActive ? 'text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="queueActiveTab"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-white border border-[#E2E8F0] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Claim ID, village, crop..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
          </div>
        </div>

        {/* Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'tenants', label: 'Tenants Only' },
              { id: 'flooded', label: 'Flooded' },
              { id: 'control', label: 'Hilltop Control' },
              { id: 'blocking', label: 'Blocking Flags' },
            ] as { id: QuickChip; label: string }[]
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChip(c.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                chip === c.id
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Tab 2 Institutional Callout */}
        {activeTab === 'field_help' && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-3 text-xs text-[#0F172A]">
            <Info className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="font-semibold">Why a separate queue?</strong> Ranking by evidence
              strength alone buries the poorest-documented tenant farmers at the bottom. Field-Help
              ensures they are visited first.
            </p>
          </div>
        )}

        {/* 4. Rich Interactive Table */}
        <SpotlightCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-mono uppercase text-[#475569]">
                  <th className="py-3 px-4">Claim ID</th>
                  <th className="py-3 px-4">Farmer Persona &amp; Tenure</th>
                  <th className="py-3 px-4">Parcel Area</th>
                  <th className="py-3 px-4 min-w-[170px]">Completeness</th>
                  <th className="py-3 px-4">Status Band</th>
                  <th className="py-3 px-4">Main Gap</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredClaims.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-[#475569]">
                      No synthetic claims match the current queue and filter combination.
                    </td>
                  </tr>
                ) : (
                  filteredClaims.map((claim) => {
                    const isTenant = claim.tenureType !== 'Registered 7/12';
                    const isAssisted =
                      claim.evidence.parcel === 'missing' || claim.waitingDays === 0;
                    const lowArea = claim.areaHectares < 0.2;
                    const mainGap = getMainGapLabel(claim);

                    return (
                      <tr
                        key={claim.id}
                        className="hover:bg-[#F8FAFC]/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                          <div>{claim.id}</div>
                          <div className="text-[10px] font-normal text-[#475569]">
                            Wait: {claim.waitingDays}d
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#0F172A]">
                            {claim.claimantLabel}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-[#475569]">{claim.village}</span>
                            {isTenant && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-[#D97706] border border-amber-200 font-mono text-[10px] font-semibold">
                                Tenant
                              </span>
                            )}
                            {isAssisted && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 font-mono text-[10px] font-semibold">
                                Assisted Entry
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-semibold text-[#0F172A]">
                            {claim.areaHectares.toFixed(2)} ha
                          </div>
                          <div className="text-[11px] text-[#475569]">{claim.crop}</div>
                          {lowArea && (
                            <span
                              title="Sub-pixel SAR & optical edge uncertainty increases below 0.2 ha"
                              className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-[#D97706] border border-amber-200 font-mono text-[10px] font-semibold cursor-help"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              &lt;0.2 ha Low Reliability
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-between font-mono text-[11px] mb-1">
                            <span className="font-bold text-[#0F172A]">
                              {claim.scoreResult.score}%
                            </span>
                            <span className="text-[#0284C7]">
                              SAR {claim.sarWaterSharePct}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden border border-[#E2E8F0]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${claim.scoreResult.score}%` }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                              className="h-full rounded-full bifrost-spectral-bar"
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <BandBadge
                            band={claim.scoreResult.band}
                            blocked={claim.scoreResult.blocked}
                          />
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] border ${
                              claim.scoreResult.blocked
                                ? 'bg-red-50 text-[#DC2626] border-red-200'
                                : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                            }`}
                          >
                            {claim.scoreResult.blocked && (
                              <ShieldAlert className="w-3 h-3 shrink-0" />
                            )}
                            {mainGap}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedClaimId(claim.id);
                              setActiveRoute('workbench');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </section>

      {/* New Disaster Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl overflow-hidden">
            <div className="h-1 w-full bifrost-spectral-bar" />
            <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Open New Disaster Event
              </h2>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="p-1 rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Disaster Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Flood', 'Fire'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDraftType(t)}
                      className={`py-2 rounded-xl border text-xs font-semibold ${
                        draftType === t
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  District / Taluka Name
                </label>
                <input
                  type="text"
                  required
                  value={draftLocation}
                  onChange={(e) => setDraftLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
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
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono"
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
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Create Event &amp; Log to SHA-256 Ledger
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

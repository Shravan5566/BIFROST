import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Info,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  createEvent,
  getClaims,
  getEvents,
  type ClaimListItem,
  type EventRow,
  type EventType,
} from '../lib/api';
import { useApp } from '../context/AppContext';
import { BandBadge } from '../components/StatusBadge';

type QueueTab = 'review' | 'field_help';

export function OfficerQueues() {
  const { openClaim } = useApp();

  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<QueueTab>('review');

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<EventType>('flood');
  const [evStart, setEvStart] = useState('2025-09-13');
  const [evEnd, setEvEnd] = useState('2025-09-28');
  const [evDistrict, setEvDistrict] = useState('Solapur, Maharashtra');
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [claimsData, eventsData] = await Promise.all([getClaims(), getEvents()]);
      setClaims(claimsData);
      setEvents(eventsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load claims from API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeEvent = events[0] ?? null;

  const kpis = useMemo(() => {
    const total = claims.length;
    const ready = claims.filter((c) => c.band === 'READY FOR OFFICER REVIEW').length;
    const more = claims.filter((c) => c.band === 'NEEDS MORE EVIDENCE').length;
    const help = claims.filter((c) => c.band === 'NEEDS FIELD HELP').length;
    return { total, ready, more, help };
  }, [claims]);

  const visibleClaims = useMemo(() => {
    if (tab === 'field_help') {
      return claims
        .filter((c) => c.band === 'NEEDS FIELD HELP')
        .sort((a, b) => b.waiting_days - a.waiting_days);
    }
    return [...claims].sort((a, b) => b.completeness - a.completeness);
  }, [claims, tab]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingEvent(true);
    setEventError(null);
    try {
      await createEvent({
        title: evTitle.trim(),
        event_type: evType,
        start_date: evStart,
        end_date: evEnd,
        district: evDistrict.trim(),
      });
      setEventModalOpen(false);
      setEvTitle('');
      await loadData();
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Failed to create event.');
    } finally {
      setCreatingEvent(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Active Event Header */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#0284C7]">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              ACTIVE DISASTER EVENT
              {activeEvent ? ` • ${activeEvent.event_type.toUpperCase()}` : ''}
            </span>
          </div>
          <h1 className="font-display text-xl font-bold text-[#0F172A]">
            {activeEvent ? activeEvent.title : 'Officer Triage Queues'}
          </h1>
          <p className="text-xs text-[#475569]">
            {activeEvent
              ? `${activeEvent.start_date} to ${activeEvent.end_date} • ${activeEvent.district}`
              : 'Live claims stored in Supabase PostgreSQL'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setEventModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Event</span>
          </button>
        </div>
      </div>

      {/* API Error Banner */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#DC2626]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 font-semibold text-[#DC2626] hover:bg-red-100 self-start sm:self-auto"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-[11px] font-mono font-semibold text-[#475569]">TOTAL CLAIMS</div>
          <div className="mt-1.5 font-display text-3xl font-bold text-[#0F172A]">
            {loading ? '—' : kpis.total}
          </div>
          <div className="mt-1 text-xs text-[#475569]">Live PostgreSQL records</div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 border-t-2 border-t-[#059669]">
          <div className="text-[11px] font-mono font-semibold text-[#059669]">
            READY FOR REVIEW
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-[#0F172A]">
            {loading ? '—' : kpis.ready}
          </div>
          <div className="mt-1 text-xs text-[#475569]">≥ 75% &amp; zero blocking flags</div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 border-t-2 border-t-[#D97706]">
          <div className="text-[11px] font-mono font-semibold text-[#D97706]">
            NEEDS MORE EVIDENCE
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-[#0F172A]">
            {loading ? '—' : kpis.more}
          </div>
          <div className="mt-1 text-xs text-[#475569]">40–74% or blocked by flag</div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 border-t-2 border-t-[#0284C7]">
          <div className="text-[11px] font-mono font-semibold text-[#0284C7]">
            NEEDS FIELD HELP
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-[#0F172A]">
            {loading ? '—' : kpis.help}
          </div>
          <div className="mt-1 text-xs text-[#475569]">&lt; 40% • Prioritized by wait time</div>
        </div>
      </div>

      {/* 2-Tab Queue Switcher */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setTab('review')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'review' ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Review Queue (By Completeness)
          </button>
          <button
            type="button"
            onClick={() => setTab('field_help')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'field_help'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Field-Help Queue (By Wait Time)
          </button>
        </div>

        {tab === 'field_help' && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 flex items-start gap-2.5 text-xs text-[#0F172A]">
            <Info className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Undocumented and verbal-lease tenants are surfaced here first by wait time so field
              volunteers can assist with mapping and witnesses. BIFROST never auto-rejects any
              claim.
            </p>
          </div>
        )}

        {/* Claims Table */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-mono uppercase text-[#475569]">
                  <th className="py-3 px-4">Claim Code</th>
                  <th className="py-3 px-4">Claimant &amp; Tenure</th>
                  <th className="py-3 px-4">Area</th>
                  <th className="py-3 px-4">Wait</th>
                  <th className="py-3 px-4">Completeness</th>
                  <th className="py-3 px-4">Band &amp; Flags</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#475569]">
                      Loading claims from database...
                    </td>
                  </tr>
                ) : visibleClaims.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#475569]">
                      No claims in this queue.
                    </td>
                  </tr>
                ) : (
                  visibleClaims.map((claim) => {
                    const hasBlocking = (claim.flags || []).some((f) => f.blocking);
                    const areaStr = claim.parcel?.area_ha
                      ? `${Number(claim.parcel.area_ha).toFixed(2)} ha`
                      : 'Unmapped';

                    return (
                      <tr
                        key={claim.id}
                        onClick={() => openClaim(claim.id)}
                        className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                          <div>{claim.claim_code}</div>
                          <div className="text-[10px] font-normal text-[#475569]">
                            {claim.status}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F172A]">
                            {claim.claimant?.name_synthetic ?? 'Synthetic Claimant'}
                          </div>
                          <div className="text-[11px] text-[#475569] capitalize">
                            {claim.claimant?.tenure_type ?? 'unknown'}
                            {claim.claimant?.assisted_entry ? ' • Assisted Entry' : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[#0F172A] whitespace-nowrap">
                          {areaStr}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#475569] whitespace-nowrap">
                          {claim.waiting_days}d
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                          {claim.completeness}%
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <BandBadge band={claim.band} blocked={hasBlocking} />
                            {(claim.flags || []).map((f) => (
                              <span
                                key={f.code}
                                className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
                                  f.blocking
                                    ? 'bg-red-50 text-[#DC2626] border-red-200'
                                    : 'bg-amber-50 text-[#D97706] border-amber-200'
                                }`}
                              >
                                {f.code}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openClaim(claim.id);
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
        </div>
      </div>

      {/* New Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Create Disaster Event
              </h2>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="p-1 rounded text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="e.g., Sina River Kharif Floods (Oct 2025)"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">Type</label>
                <select
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as EventType)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white"
                >
                  <option value="flood">Flood</option>
                  <option value="fire">Fire</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0F172A] mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={evStart}
                    onChange={(e) => setEvStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={evEnd}
                    onChange={(e) => setEvEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0F172A] mb-1">District</label>
                <input
                  type="text"
                  required
                  value={evDistrict}
                  onChange={(e) => setEvDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                />
              </div>

              {eventError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[#DC2626]">
                  {eventError}
                </div>
              )}

              <button
                type="submit"
                disabled={creatingEvent}
                className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                {creatingEvent ? 'Saving...' : 'Save Disaster Event'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

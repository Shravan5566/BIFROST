import { useMemo, useState } from 'react';
import { ArrowUpRight, Filter, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ReadinessBand } from '../lib/scoring';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { BandBadge } from '../components/StatusBadge';

type FilterTab = 'ALL' | ReadinessBand | 'BLOCKED';

export function QueuesPage() {
  const { claims, setSelectedClaimId, setActiveRoute } = useApp();
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return claims.filter((c) => {
      const matchesFilter =
        filter === 'ALL'
          ? true
          : filter === 'BLOCKED'
          ? c.scoreResult.blocked
          : c.scoreResult.band === filter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.claimantLabel.toLowerCase().includes(q) ||
        c.village.toLowerCase().includes(q) ||
        c.crop.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [claims, filter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Officer Triage Queues
          </h1>
          <p className="text-xs text-[#475569]">
            Deterministic readiness bands — zero automatic rejections. Authorised officers review every dossier.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, village, crop..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="w-4 h-4 text-[#475569] mr-1" />
        {(
          [
            { id: 'ALL', label: `All (${claims.length})` },
            { id: 'READY FOR OFFICER REVIEW', label: 'Ready for Review' },
            { id: 'NEEDS MORE EVIDENCE', label: 'Needs More Evidence' },
            { id: 'NEEDS FIELD HELP', label: 'Needs Field Help' },
            { id: 'BLOCKED', label: 'Blocked Flags' },
          ] as { id: FilterTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              filter === tab.id
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <SpotlightCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-mono uppercase text-[#475569]">
                <th className="py-3 px-4">Claim ID</th>
                <th className="py-3 px-4">Claimant &amp; Village</th>
                <th className="py-3 px-4">Crop / Area</th>
                <th className="py-3 px-4">SAR Water</th>
                <th className="py-3 px-4">Readiness Score</th>
                <th className="py-3 px-4">Band / Flags</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-xs">
              {filtered.map((claim) => (
                <tr key={claim.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">
                    {claim.id}
                    {claim.isControlParcel && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-normal text-[#475569]">
                        CONTROL
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#0F172A]">{claim.claimantLabel}</div>
                    <div className="text-[11px] text-[#475569]">
                      {claim.village} • {claim.tenureType}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-[#0F172A]">
                    {claim.crop} ({claim.areaHectares} ha)
                  </td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-[#0284C7]">
                    {claim.sarWaterSharePct}%
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">
                    {claim.scoreResult.score}%
                  </td>
                  <td className="py-3.5 px-4">
                    <BandBadge band={claim.scoreResult.band} blocked={claim.scoreResult.blocked} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClaimId(claim.id);
                        setActiveRoute('workbench');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SpotlightCard>
    </div>
  );
}

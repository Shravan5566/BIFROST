import type { ReadinessBand } from '../lib/api';

export function BandBadge({ band, blocked }: { band: ReadinessBand | string; blocked?: boolean }) {
  if (blocked) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-red-50 text-[#DC2626] border border-red-200">
        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
        BLOCKED • {band}
      </span>
    );
  }

  if (band === 'READY FOR OFFICER REVIEW') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-50 text-[#059669] border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
        {band}
      </span>
    );
  }

  if (band === 'NEEDS MORE EVIDENCE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-50 text-[#D97706] border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
        {band}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 text-[#0284C7] border border-sky-200">
      <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]" />
      {band}
    </span>
  );
}

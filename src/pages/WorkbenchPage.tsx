import { Download, RotateCcw, ShieldAlert, Sliders } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_WEIGHTS,
  EVIDENCE_LABELS,
  type BlockingFlag,
  type EvidenceKey,
  type EvidenceState,
} from '../lib/scoring';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { BandBadge } from '../components/StatusBadge';
import { ParcelMap } from '../components/ParcelMap';

const STATES: EvidenceState[] = ['present', 'partial', 'missing', 'na'];

export function WorkbenchPage() {
  const {
    claims,
    selectedClaim,
    setSelectedClaimId,
    customWeights,
    setCustomWeights,
    resetWeights,
    updateEvidence,
    toggleBlockingFlag,
    ledgers,
    appendLedgerEvent,
    language,
  } = useApp();

  const chain = ledgers[selectedClaim.id] ?? [];
  const headHash = chain.length > 0 ? chain[chain.length - 1].hash : 'INITIALIZING';

  const handleExportPdf = async () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`BIFROST FH-3 Evidence Dossier — ${selectedClaim.id}`, 14, 20);
    doc.setFontSize(10);
    doc.text(
      'DECISION SUPPORT ONLY: Organizes geospatial & witness evidence. Authorised officer decides.',
      14,
      28
    );
    doc.text(`Claimant: ${selectedClaim.claimantLabel} (${selectedClaim.maskedPhone})`, 14, 38);
    doc.text(
      `Location: ${selectedClaim.village}, ${selectedClaim.taluka}, ${selectedClaim.district}`,
      14,
      45
    );
    doc.text(
      `Crop & Area: ${selectedClaim.crop} • ${selectedClaim.areaHectares} ha • Tenure: ${selectedClaim.tenureType}`,
      14,
      52
    );
    doc.text(
      `Deterministic Score: ${selectedClaim.scoreResult.score}% (${selectedClaim.scoreResult.band})`,
      14,
      60
    );
    doc.text(`SAR Floodwater Share: ${selectedClaim.sarWaterSharePct}%`, 14, 67);
    doc.text(`Ledger Head SHA-256: ${headHash}`, 14, 75);
    doc.save(`${selectedClaim.id}-bifrost-dossier.pdf`);

    await appendLedgerEvent(selectedClaim.id, {
      eventType: 'DOSSIER_EXPORTED',
      actor: 'Officer Desk',
      summary: `Exported PDF dossier at ${selectedClaim.scoreResult.score}% (${selectedClaim.scoreResult.band})`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Claim Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              {selectedClaim.id} — {selectedClaim.claimantLabel}
            </h1>
            <BandBadge
              band={selectedClaim.scoreResult.band}
              blocked={selectedClaim.scoreResult.blocked}
            />
          </div>
          <p className="mt-1 text-xs text-[#475569]">{selectedClaim.fieldSummary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedClaim.id}
            onChange={(e) => setSelectedClaimId(e.target.value)}
            aria-label="Select claim"
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono font-semibold text-[#0F172A]"
          >
            {claims.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} ({c.scoreResult.score}%) — {c.village}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Dossier PDF</span>
          </button>
        </div>
      </div>

      {/* Top Grid: Map + NDVI/SAR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpotlightCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-[#0F172A]">
              Parcel Geometry &amp; SAR Flood Extent
            </h2>
            <span className="font-mono text-xs font-bold text-[#0284C7]">
              SAR Water: {selectedClaim.sarWaterSharePct}%
            </span>
          </div>
          <ParcelMap
            claims={claims}
            selectedClaim={selectedClaim}
            onSelectClaim={(id) => setSelectedClaimId(id)}
            height="260px"
          />
          {selectedClaim.overlapPct ? (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                <strong>{selectedClaim.overlapPct}% Geometric Overlap</strong> detected with adjacent parcel boundary.
              </span>
            </div>
          ) : null}
        </SpotlightCard>

        <SpotlightCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-sm text-[#0F172A]">
                Pre-Flood vs Post-Flood NDVI Signal
              </h2>
              <p className="text-[11px] text-[#475569]">
                Null points indicate cloud-masked optical dates (handled transparently, never interpolated).
              </p>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={selectedClaim.ndviSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: '#475569' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="ndvi"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0284C7' }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {selectedClaim.sarPasses.map((p) => (
              <div
                key={p.passId}
                className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
              >
                <div className="font-mono font-semibold text-[#0F172A]">
                  {p.passId} ({p.date})
                </div>
                <div className="text-[#475569]">
                  Water: <strong className="text-[#0284C7]">{p.waterSharePct}%</strong> •{' '}
                  {p.backscatterDb} dB
                </div>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>

      {/* Deterministic Evidence Matrix + Custom Weights + QR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SpotlightCard className="lg:col-span-2 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Deterministic Evidence Checklist ({selectedClaim.scoreResult.score}%)
              </h2>
              <p className="text-xs text-[#475569]">
                Every state change immediately recalculates readiness and appends a SHA-256 ledger event.
              </p>
            </div>
            <div className="font-mono text-xs text-[#475569]">
              {selectedClaim.scoreResult.rawWeightedSum} /{' '}
              {selectedClaim.scoreResult.maxApplicableWeight} pts
            </div>
          </div>

          <div className="space-y-2.5">
            {selectedClaim.scoreResult.breakdown.map((item) => {
              const label = EVIDENCE_LABELS[item.key][language];
              return (
                <div
                  key={item.key}
                  className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#0F172A]">{label}</div>
                    <div className="text-[11px] font-mono text-[#475569]">
                      Weight: {item.weight} • Contribution: {item.contribution}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {STATES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateEvidence(selectedClaim.id, item.key, st)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase border transition-colors ${
                          item.state === st
                            ? st === 'present'
                              ? 'bg-[#059669] text-white border-[#059669]'
                              : st === 'partial'
                              ? 'bg-[#D97706] text-white border-[#D97706]'
                              : st === 'missing'
                              ? 'bg-[#DC2626] text-white border-[#DC2626]'
                              : 'bg-slate-600 text-white border-slate-600'
                            : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Blocking Flags */}
          <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#0F172A] mr-2">Blocking Guardrails:</span>
            {(['overlapping_parcel', 'contradicting_attestations'] as BlockingFlag[]).map(
              (flag) => {
                const active = selectedClaim.blockingFlags.includes(flag);
                return (
                  <button
                    key={flag}
                    type="button"
                    onClick={() => toggleBlockingFlag(selectedClaim.id, flag)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono border transition-colors ${
                      active
                        ? 'bg-red-50 text-[#DC2626] border-red-300 font-semibold'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-50'
                    }`}
                  >
                    {active ? 'ACTIVE: ' : '+ '}
                    {flag}
                  </button>
                );
              }
            )}
          </div>
        </SpotlightCard>

        {/* Right Column: Officer Weight Overrides + Dossier QR */}
        <div className="space-y-6">
          <SpotlightCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#0284C7]" />
                <span>Officer Weight Overrides</span>
              </h2>
              <button
                type="button"
                onClick={resetWeights}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div className="space-y-2">
              {(Object.keys(DEFAULT_WEIGHTS) as EvidenceKey[]).map((key) => (
                <div key={key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#475569] truncate">{EVIDENCE_LABELS[key].en}</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={customWeights[key]}
                    onChange={(e) =>
                      setCustomWeights((prev) => ({
                        ...prev,
                        [key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-16 px-2 py-1 rounded border border-[#E2E8F0] font-mono text-right text-[#0F172A]"
                  />
                </div>
              ))}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5 flex flex-col items-center text-center space-y-3">
            <div className="text-xs font-mono font-semibold text-[#0F172A]">
              Dossier Integrity QR
            </div>
            <div className="p-3 rounded-xl border border-[#E2E8F0] bg-white">
              <QRCodeSVG
                value={JSON.stringify({
                  claimId: selectedClaim.id,
                  score: selectedClaim.scoreResult.score,
                  band: selectedClaim.scoreResult.band,
                  headHash,
                })}
                size={128}
              />
            </div>
            <div className="w-full p-2 rounded bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[10px] text-[#475569] break-all">
              HEAD: {headHash.slice(0, 24)}...
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
}

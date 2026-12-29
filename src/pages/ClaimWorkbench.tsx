import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { RippleQrCode } from '../components/ui/beui-qr-code';
import { useApp } from '../context/AppContext';
import { BandBadge } from '../components/StatusBadge';
import { ParcelMap } from '../components/ParcelMap';
import { NdviChart } from '../components/NdviChart';
import { ScoringPanel } from '../components/ScoringPanel';

type OfficerDecisionOption =
  | 'Approve for Further Action'
  | 'Request Field Visit'
  | 'Hold for Clarification';

export function ClaimWorkbench() {
  const {
    claims,
    selectedClaim,
    setSelectedClaimId,
    setActiveRoute,
    setActiveInviteCode,
    currentUser,
    invites,
    ledgers,
    appendLedgerEvent,
    recordOfficerDecision,
  } = useApp();

  const canSubmitDecision = currentUser?.role === 'officer';

  const [previewOpen, setPreviewOpen] = useState(false);
  const [sealedPacketHash, setSealedPacketHash] = useState<string | null>(null);
  const [decisionAction, setDecisionAction] =
    useState<OfficerDecisionOption>('Approve for Further Action');
  const [decisionReason, setDecisionReason] = useState('');
  const [decisionSaved, setDecisionSaved] = useState<string | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const qrCanvasWrapperRef = useRef<HTMLDivElement>(null);

  const chain = ledgers[selectedClaim.id] ?? [];
  const headHash = chain.length > 0 ? chain[chain.length - 1].hash : 'INITIALIZING';

  const latestPassDate =
    selectedClaim.sarPasses[selectedClaim.sarPasses.length - 1]?.date ?? '2025-09-24';

  const pendingNeighbourInvite = invites.find(
    (inv) => inv.claimId === selectedClaim.id && inv.role === 'neighbour' && !inv.consumed
  );

  const officerAttests = selectedClaim.attestations.filter((a) => a.role === 'officer');
  const neighbourAttests = selectedClaim.attestations.filter((a) => a.role === 'neighbour');

  const cloudGaps = selectedClaim.ndviSeries.filter(
    (p) => p.cloudMasked || p.ndvi === null
  ).length;

  const handleReRunSatellite = async () => {
    await appendLedgerEvent(selectedClaim.id, {
      eventType: 'SAR_PASS_ATTACHED',
      actor: 'SENTINEL-1/2-PIPELINE',
      summary: `Re-ran Cloud Score+ -> S2 Median NDVI -> S1 VV -16 dB -> JRC Water Mask (${selectedClaim.sarWaterSharePct}% water share)`,
      metadata: {
        sarWaterSharePct: selectedClaim.sarWaterSharePct,
      },
    });
    setScanNotice(`Satellite pass (${selectedClaim.sarWaterSharePct}% water share) logged to SHA-256 ledger.`);
  };

  const handleGenerateSealedPacket = async () => {
    const canvas = qrCanvasWrapperRef.current?.querySelector('canvas');
    const qrDataUrl = canvas ? canvas.toDataURL('image/png') : undefined;
    const { generateSealedPdfPacket } = await import('../lib/pdfPacket');
    const { packetHash } = await generateSealedPdfPacket(selectedClaim, headHash, qrDataUrl);
    setSealedPacketHash(packetHash);

    await appendLedgerEvent(selectedClaim.id, {
      eventType: 'PACKET_SEALED',
      actor: 'Officer Desk',
      summary: `Sealed Draft Claim Packet (PDF + QR) at ${selectedClaim.scoreResult.score}% • Packet SHA-256: ${packetHash.slice(0, 16)}...`,
      metadata: {
        packetHash,
      },
    });
    setPreviewOpen(true);
  };

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitDecision) return;
    if (decisionReason.trim().length < 5) {
      setDecisionError('Written officer reason must be at least 5 characters.');
      return;
    }
    setDecisionError(null);
    await recordOfficerDecision(selectedClaim.id, decisionAction, decisionReason.trim());
    setDecisionSaved(`${decisionAction} recorded in SHA-256 ledger.`);
    setDecisionReason('');
  };

  return (
    <div className="space-y-5">
      {/* Top Workbench Header & Claim Switcher */}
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
          <p className="mt-1 text-xs text-[#475569]">
            {selectedClaim.village} ({selectedClaim.gatNumber}) • {selectedClaim.taluka},{' '}
            {selectedClaim.district} • {selectedClaim.crop} ({selectedClaim.areaHectares} ha) •{' '}
            {selectedClaim.tenureType}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="claim-switcher" className="text-xs font-semibold text-[#475569]">
            Switch Claim:
          </label>
          <select
            id="claim-switcher"
            value={selectedClaim.id}
            onChange={(e) => setSelectedClaimId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono font-semibold text-[#0F172A]"
          >
            {claims.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} ({c.scoreResult.score}%) — {c.claimantLabel}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 12-Column White GovTech Bento Grid (7 cols left, 5 cols right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Geospatial Map + Multi-Season NDVI */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-sm text-[#0F172A]">
                  Geospatial Parcel &amp; Satellite Split-Scan
                </h2>
                <p className="text-[11px] text-[#475569]">
                  Sina River corridor • Sentinel-1 VV (-16 dB) &amp; Sentinel-2 L2A
                </p>
              </div>
              <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-sky-50 border border-sky-200 text-[#0284C7] font-semibold">
                Share of parcel showing water on pass of {latestPassDate}: {selectedClaim.sarWaterSharePct}%
              </span>
            </div>

            <ParcelMap
              claims={claims}
              selectedClaim={selectedClaim}
              onSelectClaim={(id) => setSelectedClaimId(id)}
              height="360px"
              showControls
              onReRunAnalysis={handleReRunSatellite}
            />

            {scanNotice && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#059669] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{scanNotice}</span>
              </div>
            )}

            {selectedClaim.blockingFlags.includes('overlapping_parcel') && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Blocking Overlap Flag:</strong> {selectedClaim.overlapPct ?? 24}%
                  geometric overlap with adjacent parcel boundary shown in crimson.
                </span>
              </div>
            )}
          </div>

          <NdviChart claim={selectedClaim} />
        </div>

        {/* RIGHT COLUMN (5 cols): Scoring, Witnesses, Uncertainties, Decision */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Rules-Based Evidence Completeness */}
          <ScoringPanel claim={selectedClaim} />

          {/* 2. Side-by-Side Witness Attestations Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#0284C7]" />
                <span>Witness Attestations (2 Neighbours + 1 Official)</span>
              </h2>
            </div>

            {selectedClaim.blockingFlags.includes('contradicting_attestations') && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-[#D97706] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Contradiction flagged between statements — held for officer clarification without
                  auto-penalizing the farmer.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Neighbour 1 */}
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] space-y-1">
                <div className="font-mono font-bold text-[#0F172A]">Neighbour #1</div>
                {neighbourAttests[0] ? (
                  <>
                    <div className="font-semibold text-[#0F172A] truncate">
                      {neighbourAttests[0].name}
                    </div>
                    <div className="font-mono text-[10px] text-[#475569]">
                      {neighbourAttests[0].maskedPhone}
                    </div>
                    <div className="text-[#475569]">Crop: {selectedClaim.crop}</div>
                    <p className="text-[#475569] leading-snug">{neighbourAttests[0].note}</p>
                  </>
                ) : (
                  <div className="text-[#DC2626] font-mono">Pending witness</div>
                )}
              </div>

              {/* Neighbour 2 */}
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] space-y-1">
                <div className="font-mono font-bold text-[#0F172A]">Neighbour #2</div>
                {neighbourAttests[1] ? (
                  <>
                    <div className="font-semibold text-[#0F172A] truncate">
                      {neighbourAttests[1].name}
                    </div>
                    <div className="font-mono text-[10px] text-[#475569]">
                      {neighbourAttests[1].maskedPhone}
                    </div>
                    <div className="text-[#475569]">Crop: {selectedClaim.crop}</div>
                    <p className="text-[#475569] leading-snug">{neighbourAttests[1].note}</p>
                  </>
                ) : (
                  <div className="space-y-2">
                    <div className="text-[#D97706] font-mono">2nd witness needed</div>
                    {pendingNeighbourInvite && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInviteCode(pendingNeighbourInvite.code);
                          setActiveRoute('attest', { directInvite: true });
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0F172A] text-white text-[10px] font-semibold hover:bg-slate-800"
                      >
                        <span>Attest ({pendingNeighbourInvite.code})</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Village Official */}
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] space-y-1">
                <div className="font-mono font-bold text-[#059669] flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Official
                </div>
                {officerAttests[0] ? (
                  <>
                    <div className="font-semibold text-[#0F172A] truncate">
                      {officerAttests[0].name}
                    </div>
                    <div className="font-mono text-[10px] text-[#475569]">
                      {officerAttests[0].maskedPhone}
                    </div>
                    <div className="text-[#475569]">Crop: {selectedClaim.crop}</div>
                    <p className="text-[#475569] leading-snug">{officerAttests[0].note}</p>
                  </>
                ) : (
                  <div className="text-[#D97706] font-mono">Official visit pending</div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Dedicated Amber Uncertainties & Limitations Card */}
          <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-5 space-y-2.5">
            <h2 className="font-display font-bold text-sm text-[#D97706] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>Uncertainties &amp; Limitations</span>
            </h2>
            <ul className="space-y-1.5 text-xs text-[#0F172A] list-disc pl-4">
              <li>
                {cloudGaps > 0
                  ? `Cloud hid ${cloudGaps} optical dates in Aug (rendered as gaps, never 0 NDVI)`
                  : 'Monsoon cloud cover can obscure optical passes during peak Kharif'}
              </li>
              <li>Boundary drawn by volunteer, not revenue survey</li>
              <li>Radar may miss water under tall canopy</li>
            </ul>
          </div>

          {/* 4. Action & Officer Decision Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <button
              type="button"
              onClick={handleGenerateSealedPacket}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Generate Draft Claim Packet (PDF + QR)</span>
            </button>

            {canSubmitDecision ? (
              <form
                onSubmit={handleRecordDecision}
                className="pt-3 border-t border-[#E2E8F0] space-y-3"
              >
                <div>
                  <h3 className="font-display font-bold text-sm text-[#0F172A]">
                    Record Authorised Officer Decision
                  </h3>
                  <p className="text-[11px] text-[#475569]">
                    The authorised officer decides outside the score. Written reason is mandatory
                    and sealed into the SHA-256 ledger.
                  </p>
                </div>

                <select
                  value={decisionAction}
                  onChange={(e) => setDecisionAction(e.target.value as OfficerDecisionOption)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A]"
                >
                  <option value="Approve for Further Action">Approve for Further Action</option>
                  <option value="Request Field Visit">Request Field Visit</option>
                  <option value="Hold for Clarification">Hold for Clarification</option>
                </select>

                <textarea
                  rows={2}
                  required
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  placeholder="Mandatory written officer reason (e.g., SAR water + 2 witness statements verified)..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-slate-400"
                />

                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Record Officer Decision to SHA-256 Ledger
                </button>

                {decisionError && (
                  <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-[#DC2626]">
                    {decisionError}
                  </div>
                )}

                {selectedClaim.decisionOutcome && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#0F172A] space-y-0.5">
                    <div className="font-semibold text-[#059669] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Recorded Decision: {selectedClaim.decisionOutcome}</span>
                    </div>
                    <p className="text-[11px] text-[#475569]">{selectedClaim.decisionReason}</p>
                  </div>
                )}

                {decisionSaved && !selectedClaim.decisionOutcome && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#059669] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{decisionSaved}</span>
                  </div>
                )}
              </form>
            ) : (
              <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center gap-1.5 font-display font-bold text-xs text-[#0F172A]">
                    <Lock className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>Read-Only Decision View ({currentUser?.role ?? 'guest'})</span>
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    Under FH-3 role separation, only a signed-in <strong>Authorised Officer</strong>{' '}
                    may record or alter formal claim decisions.
                  </p>
                </div>

                {selectedClaim.decisionOutcome && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#0F172A] space-y-0.5">
                    <div className="font-semibold text-[#059669] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Recorded Decision: {selectedClaim.decisionOutcome}</span>
                    </div>
                    <p className="text-[11px] text-[#475569]">{selectedClaim.decisionReason}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hidden QR Canvas for PDF embedding */}
      <div ref={qrCanvasWrapperRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas
          value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${selectedClaim.id}`}
          size={160}
        />
      </div>

      {/* Sealed Draft Packet Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Sealed Draft Packet — {selectedClaim.id}
              </h2>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1 rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex flex-col items-center text-center space-y-3">
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-white">
                <RippleQrCode
                  value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${selectedClaim.id}`}
                  size={168}
                  className="rounded-lg ring-0"
                />
              </div>
              <div className="text-xs text-[#0F172A] font-semibold">
                PDF Downloaded &amp; Event Sealed to SHA-256 Ledger
              </div>
              <div className="w-full p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[10px] text-[#475569] break-all space-y-1">
                {sealedPacketHash && <div>PACKET: {sealedPacketHash}</div>}
                <div>HEAD: {headHash}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useMemo } from 'react';
import {
  Anchor,
  ArrowRight,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { RippleQrCode } from '../components/ui/beui-qr-code';
import { useApp } from '../context/AppContext';

const DISPLAY_EVENT_NAMES: Record<string, string> = {
  CLAIM_INITIALIZED: 'CLAIM_CREATED',
  BOUNDARY_CAPTURED: 'BOUNDARY_CAPTURED',
  SAR_PASS_ATTACHED: 'SATELLITE_ANALYSED',
  OFFICER_ATTESTATION: 'ATTESTATION_ADDED',
  NEIGHBOUR_ATTESTATION: 'ATTESTATION_ADDED',
  PACKET_SEALED: 'PACKET_SEALED',
  DOSSIER_EXPORTED: 'PACKET_SEALED',
  OFFICER_DECISION_RECORDED: 'OFFICER_DECISION',
  EVIDENCE_UPDATED: 'EVIDENCE_UPDATED',
  BLOCK_FLAG_UPDATED: 'FLAG_UPDATED',
  DISASTER_EVENT_CREATED: 'EVENT_OPENED',
  POLICY_WEIGHTS_UPDATED: 'POLICY_WEIGHTS_UPDATED',
};

export function VerifyPage() {
  const {
    claims,
    selectedClaim,
    setSelectedClaimId,
    ledgers,
    verifications,
    tamperClaimLedger,
    restoreClaimLedger,
  } = useApp();

  const chain = ledgers[selectedClaim.id] ?? [];
  const check = verifications[selectedClaim.id];
  const isIntact = check?.valid ?? true;
  const brokenIdx = check?.brokenIndex ?? null;
  const headHash = chain.length > 0 ? chain[chain.length - 1].hash : '0'.repeat(64);

  const packetEntry = useMemo(
    () =>
      [...chain]
        .reverse()
        .find((e) => e.payload.eventType === 'PACKET_SEALED' || e.payload.eventType === 'DOSSIER_EXPORTED'),
    [chain]
  );

  const packetSha256 =
    (packetEntry?.payload.metadata?.packetHash as string | undefined) ?? headHash;

  const targetTamperIndex = chain.length > 1 ? 1 : 0;

  return (
    <div className="space-y-6">
      {/* Top Green/Slate Privacy Banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 flex items-center gap-2.5 text-xs text-[#0F172A]">
        <Lock className="w-4 h-4 text-[#059669] shrink-0" />
        <span>
          <strong className="font-semibold text-[#059669]">PUBLIC INTEGRITY VERIFICATION</strong> —
          Displays cryptographic hashes &amp; ledger continuity only. Zero personal farmer data
          exposed.
        </span>
      </div>

      {/* Header + Claim Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            QR Integrity &amp; SHA-256 Tamper Verifier
          </h1>
          <p className="text-xs text-[#475569]">
            Live browser WebCrypto verification of canonical sorted-key SHA-256 hash chains.
          </p>
        </div>

        <select
          value={selectedClaim.id}
          onChange={(e) => setSelectedClaimId(e.target.value)}
          aria-label="Select claim to verify"
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono font-semibold text-[#0F172A]"
        >
          {claims.map((c) => (
            <option key={c.id} value={c.id}>
              {c.id} — Completeness {c.scoreResult.score}%
            </option>
          ))}
        </select>
      </div>

      {/* Live Verification Shield + Tamper Simulator Controls */}
      <div
        className={`rounded-lg border-2 p-5 transition-colors duration-200 ${
          isIntact
            ? 'border-emerald-300 bg-emerald-50/40'
            : 'border-red-400 bg-red-50/70'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {isIntact ? (
              <ShieldCheck className="w-7 h-7 text-[#059669] shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-7 h-7 text-[#DC2626] shrink-0 mt-0.5" />
            )}
            <div>
              <div
                className={`font-display text-base sm:text-lg font-extrabold ${
                  isIntact ? 'text-[#059669]' : 'text-[#DC2626]'
                }`}
              >
                {isIntact
                  ? 'INTACT • ALL SHA-256 HASHES VERIFIED'
                  : `TAMPER DETECTED AT LEDGER ROW #${(brokenIdx ?? 0) + 1} — CHAIN BROKEN`}
              </div>

              {isIntact ? (
                <p className="text-xs text-[#475569] mt-0.5">
                  All {chain.length} chained events from GENESIS (0000...0000) to Ledger Head match
                  canonical SHA-256 digests.
                </p>
              ) : (
                <div className="mt-2 p-3 rounded-xl bg-white border border-red-200 font-mono text-[11px] text-[#DC2626] space-y-1">
                  <div>
                    <strong>Expected Hash:</strong> {check?.expectedHash}
                  </div>
                  <div>
                    <strong>Actual Hash:  </strong> {check?.actualHash}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                tamperClaimLedger(
                  selectedClaim.id,
                  targetTamperIndex,
                  `[TAMPER TEST] Altered SAR water share on row #2 without re-hashing`
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-[#DC2626] bg-white text-xs font-bold text-[#DC2626] hover:bg-red-50 transition-colors"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Test Tamper Detection (Mutate Row #2)</span>
            </button>

            <button
              type="button"
              onClick={() => restoreClaimLedger(selectedClaim.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Verified Ledger</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Card + QR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-9 rounded-lg border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#475569]">
              Packet SHA-256
            </div>
            <div className="mt-1 font-mono text-xs font-bold text-[#0F172A] break-all">
              {packetSha256}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#475569]">
              Ledger Head
            </div>
            <div className="mt-1 font-mono text-xs font-bold text-[#0F172A] break-all">
              {headHash}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#475569]">
              Total Chained Events
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
              {chain.length}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#475569] flex items-center gap-1">
              <Anchor className="w-3.5 h-3.5 text-[#0284C7]" />
              Daily Public GitHub Anchor
            </div>
            <div className="mt-1 font-mono text-xs font-semibold text-[#0284C7]">
              anchors.txt • UTC Hash Anchor (Simulated)
            </div>
            <div className="font-mono text-[10px] text-[#475569] truncate">
              merkle_root: {headHash.slice(0, 20)}...
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-lg border border-slate-200 bg-white p-5 flex flex-col items-center justify-center text-center space-y-2.5">
          <RippleQrCode
            value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${selectedClaim.id}`}
            size={140}
          />
          <span className="font-mono text-[10px] text-[#475569]">
            Scan to verify {selectedClaim.id}
          </span>
        </div>
      </div>

      {/* Visual Interactive SHA-256 Hash Chain Timeline */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm text-[#0F172A]">
            Visual SHA-256 Hash-Chain Timeline
          </h2>
          <span className="font-mono text-[11px] text-[#475569]">
            GENESIS = 0000...0000 → {chain.length} Events → GitHub Anchor
          </span>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-flex items-stretch gap-2 min-w-full">
            {chain.map((entry, idx) => {
              const rowNum = idx + 1;
              const isTamperedNode = !isIntact && brokenIdx === idx;
              const isDownstreamBroken = !isIntact && brokenIdx !== null && idx >= brokenIdx;
              const displayName =
                DISPLAY_EVENT_NAMES[entry.payload.eventType] ?? entry.payload.eventType;

              return (
                <div key={entry.index} className="flex items-center gap-2 shrink-0">
                  <div
                    className={`w-[245px] rounded-xl border-2 p-3.5 space-y-2 transition-all ${
                      isTamperedNode
                        ? 'border-[#DC2626] bg-red-50 shadow-md'
                        : isDownstreamBroken
                        ? 'border-red-300 bg-red-50/40'
                        : 'border-[#E2E8F0] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                          isTamperedNode
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0]'
                        }`}
                      >
                        Event {rowNum}: {displayName}
                      </span>
                      {isTamperedNode ? (
                        <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0" />
                      ) : (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            isDownstreamBroken ? 'text-[#DC2626]' : 'text-[#059669]'
                          }`}
                        />
                      )}
                    </div>

                    <p className="text-[11px] text-[#0F172A] line-clamp-2 leading-snug">
                      {isTamperedNode
                        ? 'Payload altered after sealing — digest mismatch detected.'
                        : `Verified ${displayName} record (${entry.payload.timestamp.slice(0, 10)}) • No PII exposed`}
                    </p>

                    <div className="pt-2 border-t border-[#E2E8F0] font-mono text-[10px] text-[#475569] space-y-0.5">
                      <div>prev: {entry.prevHash.slice(0, 14)}...</div>
                      <div className="text-[#0F172A] font-semibold">
                        hash: {entry.hash.slice(0, 14)}...
                      </div>
                    </div>
                  </div>

                  {/* Connector */}
                  <div className="flex flex-col items-center justify-center px-1">
                    <div
                      className={`w-8 border-t-2 ${
                        isDownstreamBroken
                          ? 'border-dashed border-[#DC2626]'
                          : 'border-solid border-[#059669]'
                      }`}
                    />
                    <ArrowRight
                      className={`w-3.5 h-3.5 -mt-2 ${
                        isDownstreamBroken ? 'text-[#DC2626]' : 'text-[#059669]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}

            {/* Final GitHub Anchor Node */}
            <div
              className={`w-[210px] rounded-xl border-2 p-3.5 flex flex-col justify-between shrink-0 ${
                isIntact
                  ? 'border-sky-200 bg-sky-50/50'
                  : 'border-dashed border-[#DC2626] bg-red-50/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold text-[#0284C7]">
                  GitHub Anchor
                </span>
                <Anchor className="w-4 h-4 text-[#0284C7]" />
              </div>
              <p className="text-[11px] text-[#475569]">
                Daily root published to <span className="font-mono">anchors.txt</span> (Simulated)
              </p>
              <div className="font-mono text-[10px] text-[#0F172A] font-semibold">
                {isIntact ? 'ANCHOR MATCHED' : 'ANCHOR INVALIDATED'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

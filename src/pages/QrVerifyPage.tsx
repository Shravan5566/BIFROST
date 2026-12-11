import { AlertTriangle, RotateCcw, ShieldCheck, Skull } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../context/AppContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';

export function QrVerifyPage() {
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
  const headHash = chain.length > 0 ? chain[chain.length - 1].hash : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            QR Dossier &amp; SHA-256 Hash-Chain Verifier
          </h1>
          <p className="text-xs text-[#475569]">
            Live browser WebCrypto SHA-256 verification. Test tampering any row to see instant chain failure.
          </p>
        </div>

        <select
          value={selectedClaim.id}
          onChange={(e) => setSelectedClaimId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono font-semibold"
        >
          {claims.map((c) => (
            <option key={c.id} value={c.id}>
              {c.id} — {c.claimantLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Verification Status Banner */}
      <SpotlightCard className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {check?.valid ? (
              <ShieldCheck className="w-6 h-6 text-[#059669] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
            )}
            <div>
              <div
                className={`font-display font-bold text-base ${
                  check?.valid ? 'text-[#059669]' : 'text-[#DC2626]'
                }`}
              >
                {check?.valid
                  ? `CHAIN VERIFIED (${chain.length} blocks intact)`
                  : `TAMPER DETECTED AT BLOCK #${check?.brokenIndex}`}
              </div>
              {!check?.valid && check && (
                <div className="mt-1 font-mono text-[11px] text-[#DC2626] space-y-0.5">
                  <div>Expected: {check.expectedHash}</div>
                  <div>Actual:   {check.actualHash}</div>
                </div>
              )}
              {check?.valid && (
                <p className="text-xs text-[#475569]">
                  Every event from GENESIS (64 zeros) to head hash matches canonical sorted-key SHA-256.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                tamperClaimLedger(
                  selectedClaim.id,
                  Math.min(1, Math.max(0, chain.length - 1)),
                  '[TAMPERED] Altered SAR water share to 99% without re-hashing'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              <Skull className="w-3.5 h-3.5" />
              <span>Simulate Tamper</span>
            </button>

            <button
              type="button"
              onClick={() => restoreClaimLedger(selectedClaim.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Clean Chain</span>
            </button>
          </div>
        </div>
      </SpotlightCard>

      {/* QR + Ledger Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SpotlightCard className="p-5 flex flex-col items-center text-center space-y-3">
          <h2 className="font-display font-bold text-sm text-[#0F172A]">
            Public Verification QR
          </h2>
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-white">
            <QRCodeSVG
              value={JSON.stringify({
                claimId: selectedClaim.id,
                valid: check?.valid ?? false,
                blocks: chain.length,
                headHash,
              })}
              size={156}
            />
          </div>
          <div className="w-full p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[10px] text-[#475569] break-all">
            HEAD: {headHash}
          </div>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-2 p-5 space-y-3">
          <h2 className="font-display font-bold text-sm text-[#0F172A]">
            Immutable Event Chain ({selectedClaim.id})
          </h2>
          <div className="space-y-2.5">
            {chain.map((entry) => {
              const isBroken = check && !check.valid && check.brokenIndex === entry.index;
              return (
                <div
                  key={entry.index}
                  className={`p-3 rounded-xl border text-xs ${
                    isBroken
                      ? 'border-red-300 bg-red-50/70'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#0F172A]">
                      #{entry.index} • {entry.payload.eventType}
                    </span>
                    <span className="font-mono text-[10px] text-[#475569]">
                      {entry.payload.actor} • {entry.payload.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-[#0F172A]">{entry.payload.summary}</p>
                  <div className="mt-2 font-mono text-[10px] text-[#475569] break-all">
                    <div>prev: {entry.prevHash}</div>
                    <div>hash: {entry.hash}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}

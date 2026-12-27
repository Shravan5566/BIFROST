import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  devRestore,
  devTamper,
  getClaims,
  verifyPacket,
  type ClaimListItem,
  type VerifyPacketResponse,
} from '../lib/api';
import { useApp } from '../context/AppContext';

export function VerifyPacket() {
  const { packetId, openVerify } = useApp();

  const [claimsWithPackets, setClaimsWithPackets] = useState<ClaimListItem[]>([]);
  const [selectedClaimUuid, setSelectedClaimUuid] = useState<string>('');
  const [data, setData] = useState<VerifyPacketResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mutating, setMutating] = useState<boolean>(false);

  const loadVerification = useCallback(async (pid: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await verifyPacket(pid);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify packet.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const claims = await getClaims();
        if (cancelled) return;
        const withPkt = claims.filter((c) => Boolean(c.latest_packet_id));
        setClaimsWithPackets(withPkt);

        if (packetId) {
          const match = withPkt.find((c) => c.latest_packet_id === packetId);
          if (match) setSelectedClaimUuid(match.id);
          await loadVerification(packetId);
        } else if (withPkt.length > 0) {
          const preferred =
            withPkt.find((c) => c.claim_code === 'CLM-009') ?? withPkt[0];
          setSelectedClaimUuid(preferred.id);
          if (preferred.latest_packet_id) {
            openVerify(preferred.latest_packet_id);
          }
        } else {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load packets.');
          setLoading(false);
        }
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [packetId, loadVerification, openVerify]);

  // Match claim UUID from loaded verification if opened via direct URL
  useEffect(() => {
    if (data && claimsWithPackets.length > 0 && !selectedClaimUuid) {
      const match = claimsWithPackets.find((c) => c.claim_code === data.claim_code);
      if (match) setSelectedClaimUuid(match.id);
    }
  }, [data, claimsWithPackets, selectedClaimUuid]);

  const handleTamper = async () => {
    if (!selectedClaimUuid || !data) return;
    setMutating(true);
    setError(null);
    try {
      await devTamper(selectedClaimUuid);
      await loadVerification(data.packet_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tamper simulation failed.');
    } finally {
      setMutating(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedClaimUuid || !data) return;
    setMutating(true);
    setError(null);
    try {
      await devRestore(selectedClaimUuid);
      await loadVerification(data.packet_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setMutating(false);
    }
  };

  const isIntact = data?.ledger_verification.valid ?? true;
  const brokenSeq = data?.ledger_verification.broken_seq;

  return (
    <div className="space-y-6">
      {/* Privacy Banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 flex items-center gap-2.5 text-xs text-[#0F172A]">
        <Lock className="w-4 h-4 text-[#059669] shrink-0" />
        <span>
          <strong className="font-semibold text-[#059669]">PUBLIC INTEGRITY CHECK</strong> — Hash
          &amp; ledger status only. Zero personal data exposed.
        </span>
      </div>

      {/* Header & Packet Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Public QR Integrity Verifier
          </h1>
          <p className="text-xs text-[#475569]">
            Server-side global SHA-256 chain verification from GENESIS against PostgreSQL ledger.
          </p>
        </div>

        {claimsWithPackets.length > 0 && (
          <select
            value={data?.packet_id ?? ''}
            onChange={(e) => {
              const pid = e.target.value;
              const match = claimsWithPackets.find((c) => c.latest_packet_id === pid);
              if (match) setSelectedClaimUuid(match.id);
              openVerify(pid);
            }}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono font-semibold text-[#0F172A]"
          >
            {claimsWithPackets.map((c) => (
              <option key={c.id} value={c.latest_packet_id ?? ''}>
                {c.claim_code} — Latest Sealed Packet
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center text-xs text-[#475569]">
          Verifying global SHA-256 ledger...
        </div>
      ) : !data ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center text-xs text-[#475569]">
          No sealed PDF packet found yet. Generate a sealed packet from Claim Detail first.
        </div>
      ) : (
        <>
          {/* Integrity Status Banner */}
          <div
            className={`rounded-xl border-2 p-5 ${
              isIntact ? 'border-emerald-300 bg-emerald-50/50' : 'border-red-400 bg-red-50/70'
            }`}
          >
            <div className="flex items-start gap-3">
              {isIntact ? (
                <ShieldCheck className="w-6 h-6 text-[#059669] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 flex-1 min-w-0">
                <div
                  className={`font-display text-base font-bold ${
                    isIntact ? 'text-[#059669]' : 'text-[#DC2626]'
                  }`}
                >
                  {isIntact
                    ? 'INTACT • ALL SHA-256 HASHES VERIFIED'
                    : `TAMPER DETECTED AT LEDGER SEQ #${brokenSeq}`}
                </div>

                {isIntact ? (
                  <p className="text-xs text-[#475569]">
                    {data.ledger_verification.total_events} global ledger event(s) verified cleanly
                    from GENESIS.
                  </p>
                ) : (
                  <div className="p-3 rounded-lg bg-white border border-red-200 font-mono text-[11px] text-[#DC2626] space-y-0.5 break-all">
                    <div>Expected: {data.ledger_verification.expected_hash}</div>
                    <div>Actual:   {data.ledger_verification.actual_hash}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Summary Card + QR */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-9 rounded-xl border border-[#E2E8F0] bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-mono text-[10px] text-[#475569]">CLAIM &amp; VERSION</div>
                <div className="mt-1 font-mono font-bold text-[#0F172A]">
                  {data.claim_code} • v{data.version}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-mono text-[10px] text-[#475569]">SEALED TIMESTAMP</div>
                <div className="mt-1 font-mono font-semibold text-[#0F172A]">
                  {data.created_at}
                </div>
              </div>
              <div className="sm:col-span-2 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-mono text-[10px] text-[#475569]">PACKET SHA-256</div>
                <div className="mt-1 font-mono text-xs font-bold text-[#0F172A] break-all">
                  {data.pdf_sha256}
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-col items-center justify-center text-center gap-2">
              <QRCodeSVG
                value={`${window.location.origin}/verify/${data.packet_id}`}
                size={104}
              />
              <span className="font-mono text-[10px] text-[#475569]">
                {data.claim_code} Verify QR
              </span>
            </div>
          </div>

          {/* Live Integrity Test (DB Tamper Demo) */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-display font-bold text-[#0F172A] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                <span>Live Integrity Test (DB Tamper Demo)</span>
              </div>
              <p className="text-[#475569]">
                Mutates a real Supabase ledger row without re-hashing, then re-runs verification.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={mutating || !selectedClaimUuid}
                onClick={handleTamper}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DC2626] bg-white text-xs font-semibold text-[#DC2626] hover:bg-red-50 disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Tamper Row #2 in Database</span>
              </button>
              <button
                type="button"
                disabled={mutating || !selectedClaimUuid}
                onClick={handleRestore}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Database Ledger</span>
              </button>
            </div>
          </div>

          {/* Chained Ledger Timeline */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
            <h2 className="font-display font-bold text-sm text-[#0F172A]">
              Sanitized SHA-256 Ledger Events ({data.timeline.length})
            </h2>

            <div className="space-y-2">
              {data.timeline.map((row) => (
                <div
                  key={row.seq}
                  className={`p-3 rounded-lg border text-xs ${
                    row.tampered
                      ? 'border-red-300 bg-red-50/70'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#0F172A]">
                      SEQ #{row.seq} • {row.event_type}
                      {row.tampered && (
                        <span className="ml-2 px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px]">
                          TAMPERED
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[10px] text-[#475569]">{row.created_at}</span>
                  </div>
                  <div className="mt-1.5 font-mono text-[10px] text-[#475569] break-all space-y-0.5">
                    <div>prev_hash: {row.prev_hash}</div>
                    <div className="text-[#0F172A] font-semibold">hash:      {row.hash}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

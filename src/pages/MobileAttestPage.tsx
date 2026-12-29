import React, { useState } from 'react';
import { CheckCircle2, Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';

export function MobileAttestPage() {
  const { claims, selectedClaim, setSelectedClaimId, addAttestation } = useApp();
  const [role, setRole] = useState<'officer' | 'neighbour'>('neighbour');
  const [name, setName] = useState('Neighbour Witness (Synthetic)');
  const [note, setNote] = useState('Confirmed standing floodwater on Sep 24 and Kharif crop.');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addAttestation(selectedClaim.id, {
      id: `ATT-${Date.now()}`,
      role,
      name,
      maskedPhone: '+91 97XXX XX501',
      timestamp: new Date().toISOString(),
      status: 'verified',
      note,
    });
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7]">
          <Smartphone className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Mobile Witness &amp; Officer Attestation
          </h1>
          <p className="text-xs text-[#475569]">
            Records field or neighbour sign-offs directly into the claim&apos;s SHA-256 ledger.
          </p>
        </div>
      </div>

      <SpotlightCard className="p-6 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">
              Target Claim
            </label>
            <select
              value={selectedClaim.id}
              onChange={(e) => setSelectedClaimId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono bg-white"
            >
              {claims.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.claimantLabel} ({c.scoreResult.score}%)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['neighbour', 'officer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setName(
                    r === 'officer'
                      ? 'Talathi Officer S. (Synthetic)'
                      : 'Neighbour Witness (Synthetic)'
                  );
                }}
                className={`py-2 rounded-xl border text-xs font-semibold capitalize ${
                  role === r
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                }`}
              >
                {r} Attestation
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">
              Attestor Name (Synthetic)
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">
              Field Observation Note
            </label>
            <textarea
              rows={3}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#059669] text-white text-xs font-semibold hover:bg-emerald-700"
          >
            Sign &amp; Append to SHA-256 Ledger
          </button>

          {submitted && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#059669] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Attestation recorded and cryptographically chained for {selectedClaim.id}.</span>
            </div>
          )}
        </form>
      </SpotlightCard>
    </div>
  );
}

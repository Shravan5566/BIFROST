import React, { useState } from 'react';
import { MapPin, PlusCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SyntheticClaim } from '../data/syntheticSolapur';
import { SpotlightCard } from '../components/ui/SpotlightCard';

export function FieldIntakePage() {
  const { addFieldClaim, setActiveRoute } = useApp();
  const [claimantLabel, setClaimantLabel] = useState('Farmer M (Synthetic)');
  const [village, setVillage] = useState('Vairagwadi (Synthetic)');
  const [crop, setCrop] = useState('Soybean');
  const [tenureType, setTenureType] =
    useState<SyntheticClaim['tenureType']>('Verbal Lease');
  const [areaHectares, setAreaHectares] = useState('0.75');
  const [hasBoundary, setHasBoundary] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `CLM-${Math.floor(100 + Math.random() * 899)}`;
    const lat = 17.851 + (Math.random() - 0.5) * 0.008;
    const lng = 75.421 + (Math.random() - 0.5) * 0.008;

    const newClaim: SyntheticClaim = {
      id,
      claimantLabel,
      maskedPhone: '+91 98XXX XX999',
      village,
      taluka: 'Madha',
      district: 'Solapur',
      crop,
      tenureType,
      areaHectares: Number(areaHectares) || 0.75,
      waitingDays: 0,
      centroid: [lat, lng],
      polygon: [
        [lat + 0.0006, lng - 0.0006],
        [lat + 0.0006, lng + 0.0006],
        [lat - 0.0006, lng + 0.0006],
        [lat - 0.0006, lng - 0.0006],
      ],
      sarWaterSharePct: 71,
      sarPasses: [
        { date: '2025-09-24', waterSharePct: 71, backscatterDb: -18.4, passId: 'S1A-IW-0924' },
      ],
      ndviSeries: [
        { date: '2025-07-18', ndvi: 0.55, cloudMasked: false },
        { date: '2025-08-05', ndvi: null, cloudMasked: true },
        { date: '2025-09-06', ndvi: 0.64, cloudMasked: false },
        { date: '2025-09-24', ndvi: 0.22, cloudMasked: false },
      ],
      evidence: {
        claimant: 'present',
        parcel: hasBoundary ? 'present' : 'missing',
        tenure: tenureType === 'Registered 7/12' ? 'present' : 'missing',
        pre_crop: 'partial',
        post_damage: 'present',
        officer_attest: 'missing',
        neighbour_attest: 'missing',
      },
      blockingFlags: [],
      attestations: [],
      fieldSummary: `Field intake registered for ${crop} (${tenureType}) in ${village}.`,
    };

    await addFieldClaim(newClaim);
    setActiveRoute('workbench');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Field Intake (Synthetic Assisted Registration)
        </h1>
        <p className="text-xs text-[#475569]">
          Helps verbal-lease or unmapped farmers capture parcel coordinates and initialize a SHA-256 dossier.
        </p>
      </div>

      <SpotlightCard className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Synthetic Claimant Label
              </label>
              <input
                type="text"
                required
                value={claimantLabel}
                onChange={(e) => setClaimantLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Village</label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Crop</label>
              <input
                type="text"
                required
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Tenure Type
              </label>
              <select
                value={tenureType}
                onChange={(e) =>
                  setTenureType(e.target.value as SyntheticClaim['tenureType'])
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
              >
                <option value="Verbal Lease">Verbal Lease</option>
                <option value="Written Lease">Written Lease</option>
                <option value="Shared Cultivation">Shared Cultivation</option>
                <option value="Registered 7/12">Registered 7/12</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Area (Hectares)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                value={areaHectares}
                onChange={(e) => setAreaHectares(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasBoundary}
                  onChange={(e) => setHasBoundary(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>Capture GPS Boundary Walk</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Initialize Synthetic Claim &amp; SHA-256 Genesis</span>
          </button>
        </form>
      </SpotlightCard>
    </div>
  );
}

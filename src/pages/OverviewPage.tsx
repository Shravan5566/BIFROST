import { ArrowRight, CheckCircle2, Droplets, FileSearch, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BlurText } from '../components/ui/BlurText';
import { CountUp } from '../components/ui/CountUp';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { TopographicBg } from '../components/ui/TopographicBg';
import { ParcelMap } from '../components/ParcelMap';
import { BandBadge } from '../components/StatusBadge';

export function OverviewPage() {
  const {
    claims,
    selectedClaim,
    setSelectedClaimId,
    setActiveRoute,
    verifications,
    ledgersReady,
    language,
  } = useApp();

  const readyCount = claims.filter(
    (c) => c.scoreResult.band === 'READY FOR OFFICER REVIEW'
  ).length;
  const moreEvidenceCount = claims.filter(
    (c) => c.scoreResult.band === 'NEEDS MORE EVIDENCE'
  ).length;
  const fieldHelpCount = claims.filter(
    (c) => c.scoreResult.band === 'NEEDS FIELD HELP'
  ).length;
  const validLedgers = Object.values(verifications).filter((v) => v.valid).length;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8">
        <TopographicBg />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[11px] font-mono font-semibold text-[#0F172A]">
            <span className="w-2 h-2 rounded-full bg-[#059669]" />
            {language === 'en'
              ? 'INCURSION 2027 • FH-3 SOLAPUR SINA RIVER FLOOD (SEP 13–28, 2025)'
              : 'INCURSION 2027 • FH-3 सोलापूर सीना नदी पूर (१३–२८ सप्टें २०२५)'}
          </div>

          <BlurText
            as="h1"
            text={
              language === 'en'
                ? 'Deterministic Geospatial Evidence Reconstruction for Disaster Claims'
                : 'आपत्ती नुकसानभरपाई दाव्यांसाठी भू-स्थानिक पुरावा पुनर्रचना'
            }
            className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight"
          />

          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {language === 'en'
              ? 'BIFROST combines Sentinel-1 SAR inundation passes, cloud-aware NDVI crop signals, parcel geometry, and witness attestations into a transparent, SHA-256 tamper-evident dossier—with zero black-box ML.'
              : 'BIFROST उपग्रह SAR पूर नकाशे, NDVI पीक निर्देशांक, शेतजमीन सीमा आणि साक्षीदारांचे जबाब एकत्रित करून पारदर्शक व SHA-256 सुरक्षित दस्तऐवज तयार करते.'}
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveRoute('queues')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <span>{language === 'en' ? 'Open Officer Queues' : 'अधिकारी रांग पहा'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('workbench')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              <FileSearch className="w-4 h-4 text-[#0284C7]" />
              <span>
                {language === 'en'
                  ? `Inspect ${selectedClaim.id} Workbench`
                  : `${selectedClaim.id} कार्यक्षेत्र उघडा`}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs font-mono text-[#475569]">
            <span>READY FOR REVIEW</span>
            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">
            <CountUp to={readyCount} />
            <span className="text-sm font-normal text-[#475569] ml-1">/ {claims.length}</span>
          </div>
          <p className="mt-1 text-xs text-[#475569]">Score ≥ 75% &amp; zero blocking flags</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs font-mono text-[#475569]">
            <span>NEEDS MORE EVIDENCE</span>
            <FileSearch className="w-4 h-4 text-[#D97706]" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-[#D97706]">
            <CountUp to={moreEvidenceCount} />
          </div>
          <p className="mt-1 text-xs text-[#475569]">40–74% or held by overlap/dispute</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs font-mono text-[#475569]">
            <span>NEEDS FIELD HELP</span>
            <Droplets className="w-4 h-4 text-[#0284C7]" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-[#0284C7]">
            <CountUp to={fieldHelpCount} />
          </div>
          <p className="mt-1 text-xs text-[#475569]">&lt; 40% (e.g. verbal-lease unmapped)</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs font-mono text-[#475569]">
            <span>SHA-256 CHAINS VALID</span>
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">
            {ledgersReady ? <CountUp to={validLedgers} /> : '—'}
            <span className="text-sm font-normal text-[#475569] ml-1">/ {claims.length}</span>
          </div>
          <p className="mt-1 text-xs text-[#475569]">WebCrypto canonical hash-chain</p>
        </SpotlightCard>
      </section>

      {/* Sina River Map + Highlighted Synthetic Scenarios */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SpotlightCard className="lg:col-span-2 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#0F172A]">
                Sina River Corridor — Solapur Synthetic Parcels
              </h2>
              <p className="text-xs text-[#475569]">
                Click any parcel polygon to inspect its SAR water share &amp; deterministic score.
              </p>
            </div>
            <span className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">
              17.852°N, 75.421°E
            </span>
          </div>
          <ParcelMap
            claims={claims}
            selectedClaim={selectedClaim}
            onSelectClaim={(id) => setSelectedClaimId(id)}
            height="340px"
          />
        </SpotlightCard>

        <SpotlightCard className="p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-base text-[#0F172A]">
              Key Benchmark Scenarios
            </h2>
            {['CLM-014', 'CLM-009', 'CLM-040', 'CLM-044', 'CLM-022'].map((id) => {
              const c = claims.find((item) => item.id === id);
              if (!c) return null;
              const isSelected = c.id === selectedClaim.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedClaimId(c.id);
                    setActiveRoute('workbench');
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-[#0284C7] bg-sky-50/40'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs text-[#0F172A]">
                      {c.id} • {c.crop}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#0F172A]">
                      {c.scoreResult.score}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#475569] truncate">{c.village}</span>
                    <BandBadge band={c.scoreResult.band} blocked={c.scoreResult.blocked} />
                  </div>
                </button>
              );
            })}
          </div>
        </SpotlightCard>
      </section>
    </div>
  );
}

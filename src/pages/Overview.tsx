import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Play,
  Radar,
  Satellite,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { RippleQrCode } from '../components/ui/beui-qr-code';
import { useApp, getDefaultRouteForRole } from '../context/AppContext';
import { BlurText } from '../components/ui/BlurText';
import { BifrostLogo } from '../components/ui/BifrostLogo';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { TopographicBg } from '../components/ui/TopographicBg';

const GeoTerrainDiorama = lazy(() => import('../components/ui/GeoTerrainDiorama'));
const SatelliteSplitScanCard = lazy(() =>
  import('../components/SatelliteSplitScanCard').then((m) => ({
    default: m.SatelliteSplitScanCard,
  }))
);

function ConvergenceGraphic() {
  return (
    <SpotlightCard className="p-6 sm:p-8 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6 pb-4 border-b border-[#E2E8F0]">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
            Evidence Convergence Pipeline
          </h2>
          <p className="text-xs text-[#475569]">
            How multi-sensor satellite data &amp; village witnesses converge into one deterministic,
            tamper-evident dossier.
          </p>
        </div>
        <span className="px-3 py-1 rounded-md border border-slate-200 bg-[#F8FAFC] text-xs font-medium text-[#0F172A]">
          Rule-Based Verification
        </span>
      </div>

      {/* Spacious Full-Width Convergence Layout */}
      <div className="relative grid grid-cols-1 md:grid-cols-[1.1fr_auto_1.1fr] items-center gap-6 md:gap-4">
        {/* Left: 3 Input Cards */}
        <div className="relative z-10 flex flex-col gap-3.5">
          {/* 1. Sentinel-2 NDVI */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
            <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[#059669] shrink-0">
              <Satellite className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                Sentinel-2 NDVI
              </div>
              <div className="font-mono text-[11px] text-[#059669] truncate">
                12–24m Crop History (Cloud-Gap Aware)
              </div>
            </div>
          </div>

          {/* 2. Sentinel-1 SAR & NASA FIRMS */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
            <div className="p-2 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7] shrink-0">
              <Radar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                Sentinel-1 SAR &amp; NASA FIRMS
              </div>
              <div className="font-mono text-[11px] text-[#0284C7] truncate">
                Cloud-Piercing Floods &amp; Fire Anomalies
              </div>
            </div>
          </div>

          {/* 3. 3 Village Witnesses */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[#D97706] shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                3 Village Witnesses
              </div>
              <div className="font-mono text-[11px] text-[#D97706] truncate">
                2 Neighbours + 1 Official (Marathi / EN)
              </div>
            </div>
          </div>
        </div>

        {/* Center: Animated Beams + Central BIFROST Hub */}
        <div className="relative flex items-center justify-center py-4 md:py-0 md:px-10">
          <svg
            aria-hidden="true"
            viewBox="0 0 240 220"
            className="hidden md:block absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            preserveAspectRatio="none"
          >
            {/* Base static subtle tracks */}
            <path
              d="M -24 34 C 48 34, 62 110, 120 110"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            <path
              d="M -24 110 L 120 110"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            <path
              d="M -24 186 C 48 186, 62 110, 120 110"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            <path
              d="M 120 110 L 264 110"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2.2"
            />

            {/* Emerald pulse path (Top -> Hub) */}
            <motion.path
              d="M -24 34 C 48 34, 62 110, 120 110"
              fill="none"
              stroke="#059669"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="28 160"
              animate={{ strokeDashoffset: [188, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
            />

            {/* Cyan pulse path (Middle -> Hub) */}
            <motion.path
              d="M -24 110 L 120 110"
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="24 140"
              animate={{ strokeDashoffset: [164, 0] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: 'linear', delay: 0.3 }}
            />

            {/* Gold pulse path (Bottom -> Hub) */}
            <motion.path
              d="M -24 186 C 48 186, 62 110, 120 110"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="28 160"
              animate={{ strokeDashoffset: [188, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'linear', delay: 0.6 }}
            />

            {/* Output spectral pulse (Hub -> Sealed Packet) */}
            <motion.path
              d="M 120 110 L 264 110"
              fill="none"
              stroke="url(#outSpectral)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray="30 130"
              animate={{ strokeDashoffset: [160, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'linear', delay: 0.2 }}
            />
            <defs>
              <linearGradient
                id="outSpectral"
                x1="120"
                y1="110"
                x2="264"
                y2="110"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#059669" />
                <stop offset="50%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
          </svg>

          {/* Central Hub Node */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-[#E2E8F0] shadow-md ring-4 ring-slate-50">
              <BifrostLogo showWordmark={false} size="md" />
            </div>
            <span className="mt-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0F172A] bg-white px-2 py-0.5 rounded border border-[#E2E8F0]">
              Rule Engine
            </span>
          </div>
        </div>

        {/* Right: Sealed Draft Claim Packet Preview (PDF + QR) */}
        <div className="relative z-10 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#059669]">
              <ShieldCheck className="w-4 h-4" />
              SEALED PACKET
            </span>
            <span className="px-2.5 py-0.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-[#475569]">
              Document · QR
            </span>
          </div>

          <div className="flex items-center gap-3.5 bg-white p-3 rounded-xl border border-[#E2E8F0]">
            <div className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white shrink-0">
              <RippleQrCode
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify`}
                size={84}
                className="rounded-lg ring-0"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                Draft Claim Dossier
              </div>
              <div className="font-mono text-[11px] text-[#475569] truncate">
                Geospatial + Community Evidence Packet
              </div>
              <div className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#059669]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                SHA-256 Sealed • Ready for Review
              </div>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-[#0284C7]" />
              SHA-256 Hash Chain
            </span>
            <span className="text-[#0F172A] font-semibold">Authorised Officer Decides</span>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}

export function Overview() {
  const { currentUser, setActiveRoute } = useApp();

  const handlePrimaryPortalAction = () => {
    if (currentUser) {
      setActiveRoute(getDefaultRouteForRole(currentUser.role));
    } else {
      setActiveRoute('login');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Hero Section with Interactive 3D GeoTerrainDiorama */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:p-10 shadow-xs">
        <TopographicBg />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#475569]">
              India Disaster Evidence Platform · Sentinel-1/2 · Bhuvan · NASA FIRMS
            </p>

            <BlurText
              as="h1"
              text="Rebuilding Lost Farm Proof When Disasters Erase Paperwork"
              className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-[1.12]"
            />

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
              Satellite evidence (flood SAR &amp; fire thermal) shows what struck a farm anywhere in
              India. BIFROST helps rebuild who cultivated it—and honestly flags every gap.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handlePrimaryPortalAction}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bifrost-spectral-bar text-white text-sm font-bold shadow-sm hover:opacity-95 transition-opacity"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>
                  {currentUser ? 'Open Active Portal' : 'Sign In to Governance Portal'}
                </span>
              </button>

              <a
                href="#evidence-pipeline"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#0F172A] text-[#0F172A] text-sm font-bold hover:bg-[#F8FAFC] transition-colors"
              >
                <span>How It Works</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right Column: Interactive 3D Geospatial Farmland Diorama */}
          <div className="lg:col-span-6">
            <div className="relative min-h-[360px] sm:min-h-[410px] w-full flex items-center">
              <Suspense
                fallback={
                  <div className="h-[360px] sm:h-[410px] w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center text-xs font-mono text-[#475569]">
                    Loading 3D geospatial terrain...
                  </div>
                }
              >
                <GeoTerrainDiorama />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Evidence Convergence Pipeline */}
      <section id="evidence-pipeline" aria-label="Evidence convergence pipeline">
        <ConvergenceGraphic />
      </section>

      {/* 3. Interactive Before / After Satellite Parcel Scan */}
      <section id="satellite-split-scan" aria-label="Before and after satellite parcel scan">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl h-[420px] rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center text-xs font-mono text-[#475569]">
              Loading satellite comparator...
            </div>
          }
        >
          <SatelliteSplitScanCard />
        </Suspense>
      </section>
    </div>
  );
}

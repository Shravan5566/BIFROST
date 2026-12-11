import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  MapPin,
  Play,
  Radar,
  Satellite,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp, type AppRoute } from '../context/AppContext';
import { BlurText } from '../components/ui/BlurText';
import { BifrostLogo } from '../components/ui/BifrostLogo';
import { GlassCube } from '../components/ui/glass-cube';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { TopographicBg } from '../components/ui/TopographicBg';

interface RoleStep {
  step: string;
  title: string;
  subtitle: string;
  route: AppRoute;
  accent: string;
}

const ROLE_FLOW_STEPS: RoleStep[] = [
  {
    step: '01',
    title: '1. Officer Opens Event',
    subtitle: 'Triage Solapur Sina flood claims by transparent readiness bands.',
    route: 'queues',
    accent: 'text-[#0F172A] bg-slate-100 border-slate-200',
  },
  {
    step: '02',
    title: '2. Volunteer Maps Parcel',
    subtitle: 'Assist verbal-lease farmers with GPS boundary & crop intake.',
    route: 'intake',
    accent: 'text-[#0284C7] bg-sky-50 border-sky-200',
  },
  {
    step: '03',
    title: '3. Neighbours Attest (Marathi/EN)',
    subtitle: 'Capture 2 neighbour + 1 official witness sign-offs on mobile.',
    route: 'attest',
    accent: 'text-[#D97706] bg-amber-50 border-amber-200',
  },
  {
    step: '04',
    title: '4. Sealed QR Packet & Officer Decision',
    subtitle: 'Verify SHA-256 hash chain & export tamper-evident PDF dossier.',
    route: 'verify',
    accent: 'text-[#059669] bg-emerald-50 border-emerald-200',
  },
];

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
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-[11px] font-semibold text-[#059669]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-pulse" />
          DETERMINISTIC SYNC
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

          {/* 2. Sentinel-1 SAR */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
            <div className="p-2 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7] shrink-0">
              <Radar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                Sentinel-1 SAR
              </div>
              <div className="font-mono text-[11px] text-[#0284C7] truncate">
                Cloud-Piercing Flood Water (-16 dB)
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
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-[#059669] border border-emerald-200 font-semibold">
              PDF + QR
            </span>
          </div>

          <div className="flex items-center gap-3.5 bg-white p-3 rounded-xl border border-[#E2E8F0]">
            <div className="p-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] shrink-0">
              <QRCodeSVG value="BIFROST-FH3:CLM-014:SHA256-SEALED" size={62} level="L" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                Draft Claim Dossier
              </div>
              <div className="font-mono text-[11px] text-[#475569] truncate">
                CLM-014 • 1.12 ha Soybean
              </div>
              <div className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#059669]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                100% Evidence Ready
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
  const { setActiveRoute, setDemoOpen } = useApp();

  return (
    <div className="space-y-6">
      {/* 1. Hero Section with Minimal 3D GlassCube */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:p-10 shadow-xs">
        <TopographicBg />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[10px] sm:text-[11px] font-mono font-semibold text-[#0F172A] tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[#059669]" />
              <span>FH-3 SPACE TRACK • SENTINEL-1/2 + ISRO BHUVAN + VILLAGE ATTESTATION</span>
            </div>

            <BlurText
              as="h1"
              text="Rebuilding Lost Farm Proof When Disasters Erase Paperwork"
              className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15]"
            />

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Satellite tools show what happened to a field. BIFROST helps rebuild who farmed
              it—and honestly flags every gap.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bifrost-spectral-bar text-white text-xs sm:text-sm font-bold shadow-sm hover:opacity-95 transition-opacity"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Start Interactive Judge Demo</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveRoute('queues')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#0F172A] text-[#0F172A] text-xs sm:text-sm font-bold hover:bg-[#F8FAFC] transition-colors"
              >
                <span>Open Officer Queues</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Minimal Interactive 3D GlassCube with BIFROST Logo */}
          <div className="lg:col-span-6">
            <div className="relative h-[320px] sm:h-[360px] w-full rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-sm bg-[#E2E4E8]">
              <GlassCube
                lightColors={['#059669', '#0284C7', '#38BDF8', '#F59E0B']}
                glassColor="#E6F4F1"
                clarity={0.54}
                glow={1.85}
                shadow={1}
                shadowTint={0.82}
                theme="light"
                wheelZoom={false}
                className="h-full w-full"
              />

              {/* Minimal, aesthetic frosted badge with attached BIFROST logo */}
              <div className="pointer-events-none absolute top-3.5 left-3.5 z-20 inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/85 backdrop-blur-md border border-white/90 shadow-xs">
                <BifrostLogo showWordmark={false} size="sm" />
                <span className="h-3.5 w-px bg-slate-300" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0F172A]">
                  Evidence Prism
                </span>
              </div>

              <div className="pointer-events-none absolute bottom-3 right-3.5 z-20 px-2.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-white/90 font-mono text-[10px] font-medium text-[#475569]">
                Drag to orbit
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Real-World Context Strip */}
      <section
        aria-label="Real-world disaster relief context"
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <SpotlightCard className="p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            National Claim Scale Gap
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#0F172A]">
            56.80 Cr vs 23.22 Cr
          </div>
          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
            PMFBY enrolments vs settled claims (PIB Mar 2024; distinct units, illustrates scale)
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D97706]">
            Documentation Bottleneck
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#0F172A]">
            ₹161 Cr / ₹209.10 Cr
          </div>
          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
            Undistributed Konkan orchard relief (Sep 2026); ~83k lacked Farmer ID / e-KYC
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
            Human-in-the-Loop Guarantee
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#0F172A]">
            0 Auto-Rejections
          </div>
          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
            Transparent rules-based bands; low-paper tenants route to Field Help first
          </p>
        </SpotlightCard>
      </section>

      {/* 3. Interactive Role Flow Preview Strip */}
      <section aria-label="End-to-end human workflow" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#475569]">
            End-to-End Field &amp; Officer Workflow
          </h2>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#475569]">
            <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
            Click any step to open view
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ROLE_FLOW_STEPS.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveRoute(item.route)}
              className="group text-left focus:outline-none"
            >
              <SpotlightCard className="p-4 h-full transition-transform duration-150 group-hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border ${item.accent}`}
                  >
                    STEP {item.step}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#475569] group-hover:text-[#0F172A] group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">{item.subtitle}</p>
              </SpotlightCard>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Dedicated Spacious Evidence Convergence Pipeline Section */}
      <section aria-label="Evidence convergence pipeline">
        <ConvergenceGraphic />
      </section>
    </div>
  );
}

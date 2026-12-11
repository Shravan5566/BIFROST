import React from 'react';
import { BarChart3, Play, ShieldAlert } from 'lucide-react';
import { useApp, type AppRoute } from '../context/AppContext';
import { BifrostLogo } from './ui/BifrostLogo';
import { RevealText } from './ui/reveal-text';

const NAV_TABS: { id: AppRoute; en: string; mr: string }[] = [
  { id: 'overview', en: 'Overview', mr: 'आढावा' },
  { id: 'queues', en: 'Officer Queues', mr: 'अधिकारी रांग' },
  { id: 'workbench', en: 'Claim Workbench', mr: 'दावा कार्यक्षेत्र' },
  { id: 'intake', en: 'Field Intake', mr: 'क्षेत्रीय नोंदणी' },
  { id: 'attest', en: 'Mobile Attest', mr: 'मोबाईल साक्ष' },
  { id: 'verify', en: 'QR Verify', mr: 'QR पडताळणी' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    activeRoute,
    setActiveRoute,
    language,
    setLanguage,
    fontScale,
    setFontScale,
    setDemoOpen,
    setMetricsOpen,
  } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      {/* 3px full-width top spectral gradient accent bar */}
      <div className="h-[3px] w-full bifrost-spectral-bar shrink-0" />

      {/* 32px official utility strip */}
      <div className="min-h-[32px] bg-[#0F172A] text-white px-4 sm:px-6 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tracking-wide">
        <span className="truncate">
          {language === 'en'
            ? 'GOVTECH DECISION-SUPPORT PROTOTYPE • SINA RIVER FLOOD RESPONSE (SYNTHETIC DATA)'
            : 'शासन निर्णय-सहाय्य प्रणाली • सीना नदी पूर प्रतिसाद (कृत्रिम डेटा)'}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          {/* Font size scaler A- / A / A+ */}
          <div className="flex items-center rounded border border-slate-700 bg-slate-800/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setFontScale('sm')}
              aria-label="Decrease font size"
              className={`px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                fontScale === 'sm' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontScale('md')}
              aria-label="Default font size"
              className={`px-2 py-0.5 text-[10px] font-semibold border-x border-slate-700 transition-colors ${
                fontScale === 'md' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontScale('lg')}
              aria-label="Increase font size"
              className={`px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                fontScale === 'lg' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              A+
            </button>
          </div>

          {/* Language Switcher EN | मराठी */}
          <div className="flex items-center rounded border border-slate-700 bg-slate-800/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                language === 'en' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('mr')}
              className={`px-2 py-0.5 text-[10px] font-semibold border-l border-slate-700 font-devanagari transition-colors ${
                language === 'mr' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              मराठी
            </button>
          </div>
        </div>
      </div>

      {/* Clean white sticky navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveRoute('overview')}
            className="text-left focus:outline-none"
          >
            <BifrostLogo size="md" showWordmark />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0]"
          >
            {NAV_TABS.map((tab) => {
              const active = activeRoute === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveRoute(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-[#0F172A] shadow-sm border border-[#E2E8F0]'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-white/60'
                  }`}
                >
                  {language === 'en' ? tab.en : tab.mr}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMetricsOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>{language === 'en' ? 'Impact & Metrics' : 'प्रभाव आणि मापदंड'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="bifrost-gradient-border inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-[#0F172A] shadow-sm hover:shadow transition-all shrink-0"
            >
              <Play className="w-3.5 h-3.5 text-[#059669] fill-[#059669]" />
              <span>{language === 'en' ? 'Run Live Demo' : 'थेट प्रात्यक्षिक'}</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet scrollable nav */}
        <div className="lg:hidden border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto">
          {NAV_TABS.map((tab) => {
            const active = activeRoute === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveRoute(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0F172A] border border-[#E2E8F0] shadow-sm'
                    : 'text-[#475569]'
                }`}
              >
                {language === 'en' ? tab.en : tab.mr}
              </button>
            );
          })}
        </div>

        {/* Persistent subtle legal guardrail bar directly below navbar */}
        <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-4 sm:px-6 py-1.5">
          <div className="max-w-7xl mx-auto flex items-center gap-2 text-[11px] text-[#475569]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <p className="leading-snug">
              {language === 'en' ? (
                <>
                  <strong className="font-semibold text-[#0F172A]">DECISION SUPPORT ONLY</strong> — BIFROST organizes geospatial &amp; witness evidence. It never proves legal ownership, approves/rejects compensation, or computes payout amounts. The authorised officer decides.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-[#0F172A]">केवळ निर्णय-सहाय्य प्रणाली</strong> — BIFROST भू-स्थानिक व साक्षी पुरावे एकत्रित करते. ती कायदेशीर मालकी सिद्ध करत नाही, नुकसानभरपाई मंजूर/नाकारत नाही किंवा रक्कम ठरवत नाही. अंतिम निर्णय सक्षम अधिकारी घेतात.
                </>
              )}
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>

      {/* Clean GovTech Footer with Interactive RevealText */}
      <footer className="mt-10 border-t border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col items-center text-center gap-4">
          <RevealText
            text="BIFROST"
            textColor="text-[#0F172A]"
            overlayColor="spectral"
            fontSize="text-5xl sm:text-7xl md:text-8xl"
            letterDelay={0.08}
            overlayDelay={0.05}
            overlayDuration={0.45}
            springDuration={600}
          />
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#475569]">
            <span>INCURSION 2027 • TRACK 3 FH-3</span>
            <span className="hidden sm:inline">•</span>
            <span>SINA RIVER FLOOD RESPONSE • SYNTHETIC DEMO</span>
            <span className="hidden sm:inline">•</span>
            <span className="text-[#0284C7] font-semibold">
              Hover letters to reveal Earth imagery
            </span>
          </div>
        </div>
        <div className="h-[3px] w-full bifrost-spectral-bar" />
      </footer>
    </div>
  );
}

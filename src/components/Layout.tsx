import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useApp, type AppView } from '../context/AppContext';
import { BifrostLogo } from './ui/BifrostLogo';

const NAV_TABS: { id: AppView; en: string; mr: string }[] = [
  { id: 'queues', en: 'Officer Queues', mr: 'अधिकारी रांग' },
  { id: 'claim', en: 'Claim Detail', mr: 'दावा तपशील' },
  { id: 'intake', en: 'New Claim (Field Intake)', mr: 'नवीन दावा नोंदणी' },
  { id: 'attest', en: 'Mobile Attest', mr: 'मोबाईल साक्ष' },
  { id: 'verify', en: 'QR Verify', mr: 'QR पडताळणी' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    view,
    language,
    setLanguage,
    fontScale,
    setFontScale,
    openQueues,
    openClaim,
    openIntake,
    openAttest,
    openVerify,
  } = useApp();

  const handleTabClick = (tab: AppView) => {
    if (tab === 'queues') openQueues();
    else if (tab === 'claim') openClaim();
    else if (tab === 'intake') openIntake();
    else if (tab === 'attest') openAttest();
    else if (tab === 'verify') openVerify();
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      {/* Thin 3px logo gradient hairline at very top */}
      <div className="h-[3px] w-full bifrost-spectral-bar shrink-0" />

      {/* Compact top utility bar */}
      <div className="bg-[#0F172A] text-white px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="truncate">
          {language === 'en'
            ? 'BIFROST FH-3 • GEOSPATIAL EVIDENCE DECISION-SUPPORT'
            : 'BIFROST FH-3 • भू-स्थानिक पुरावा निर्णय-सहाय्य प्रणाली'}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center rounded border border-slate-700 bg-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setFontScale('sm')}
              aria-label="Small font size"
              className={`px-2 py-0.5 text-[10px] font-semibold ${
                fontScale === 'sm' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontScale('md')}
              aria-label="Normal font size"
              className={`px-2 py-0.5 text-[10px] font-semibold border-x border-slate-700 ${
                fontScale === 'md' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontScale('lg')}
              aria-label="Large font size"
              className={`px-2 py-0.5 text-[10px] font-semibold ${
                fontScale === 'lg' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              A+
            </button>
          </div>

          <div className="flex items-center rounded border border-slate-700 bg-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-0.5 text-[10px] font-semibold ${
                language === 'en' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('mr')}
              className={`px-2 py-0.5 text-[10px] font-semibold border-l border-slate-700 font-devanagari ${
                language === 'mr' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              मराठी
            </button>
          </div>
        </div>
      </div>

      {/* Clean white sticky navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={openQueues}
            className="text-left focus:outline-none shrink-0"
          >
            <BifrostLogo size="md" showWordmark />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-lg border border-[#E2E8F0]"
          >
            {NAV_TABS.map((tab) => {
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabClick(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-white'
                  }`}
                >
                  {language === 'en' ? tab.en : tab.mr}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mobile scrollable tabs */}
        <div className="md:hidden border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto">
          {NAV_TABS.map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap ${
                  active ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                }`}
              >
                {language === 'en' ? tab.en : tab.mr}
              </button>
            );
          })}
        </div>

        {/* Persistent legal disclaimer bar on every view */}
        <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-4 sm:px-6 py-1.5">
          <div className="max-w-7xl mx-auto flex items-center gap-2 text-[11px] text-[#475569]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <p className="leading-snug">
              {language === 'en' ? (
                <>
                  <strong className="font-semibold text-[#0F172A]">DECISION SUPPORT ONLY</strong> — BIFROST organizes geospatial &amp; witness evidence. It never proves legal ownership, approves/rejects relief, or computes payable amounts. The authorised officer decides.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-[#0F172A]">केवळ निर्णय-सहाय्य प्रणाली</strong> — BIFROST भू-स्थानिक व साक्षी पुरावे एकत्रित करते. ती कायदेशीर मालकी सिद्ध करत नाही, मदत मंजूर/नाकारत नाही किंवा देय रक्कम ठरवत नाही. सक्षम अधिकारी अंतिम निर्णय घेतात.
                </>
              )}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}

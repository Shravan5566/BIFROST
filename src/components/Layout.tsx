import React from 'react';
import { LogOut, ShieldAlert, User } from 'lucide-react';
import { useApp, type AppRoute, type UserRole } from '../context/AppContext';
import { BifrostLogo } from './ui/BifrostLogo';
import { RevealText } from './ui/reveal-text';
import { SlideTabs } from './ui/slide-tabs';

interface NavTabSpec {
  id: AppRoute;
  en: string;
  mr: string;
}

function getNavTabsForRole(role: UserRole | null): NavTabSpec[] {
  if (!role) {
    return [{ id: 'overview', en: 'Overview', mr: 'आढावा' }];
  }
  if (role === 'admin') {
    return [
      { id: 'admin', en: 'Admin Console', mr: 'प्रशासन कक्ष' },
      { id: 'queues', en: 'Officer Queues', mr: 'अधिकारी रांग' },
      { id: 'workbench', en: 'Claim Workbench', mr: 'दावा कार्यक्षेत्र' },
      { id: 'farmer', en: 'Farmer Portal', mr: 'शेतकरी कक्ष' },
      { id: 'verify', en: 'QR Verify', mr: 'QR पडताळणी' },
    ];
  }
  if (role === 'officer') {
    return [
      { id: 'queues', en: 'Officer Queues', mr: 'अधिकारी रांग' },
      { id: 'workbench', en: 'Claim Workbench', mr: 'दावा कार्यक्षेत्र' },
      { id: 'verify', en: 'QR Verify', mr: 'QR पडताळणी' },
    ];
  }
  return [
    { id: 'farmer', en: 'Farmer Portal', mr: 'शेतकरी कक्ष' },
    { id: 'intake', en: 'Field Intake', mr: 'क्षेत्रीय नोंदणी' },
    { id: 'attest', en: 'Witness Attest', mr: 'साक्षीदार जबाब' },
    { id: 'verify', en: 'QR Verify', mr: 'QR पडताळणी' },
  ];
}

const ROLE_SHORT: Record<UserRole, string> = {
  admin: 'ADMIN',
  officer: 'OFFICER',
  farmer: 'FARMER / CSC',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    activeRoute,
    setActiveRoute,
    currentUser,
    logout,
    language,
    setLanguage,
  } = useApp();

  const visibleTabs = getNavTabsForRole(currentUser?.role ?? null);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      {/* 3px full-width top spectral gradient accent bar */}
      <div className="h-[3px] w-full bifrost-spectral-bar shrink-0" />

      {/* Clean white sticky navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveRoute('overview')}
            className="text-left focus:outline-none shrink-0"
          >
            <BifrostLogo size="md" showWordmark />
          </button>

          <nav aria-label="Primary navigation" className="hidden lg:block">
            <SlideTabs
              tabs={visibleTabs.map((tab) => ({
                id: tab.id,
                label: language === 'en' ? tab.en : tab.mr,
              }))}
              activeId={activeRoute}
              onSelect={(id) => setActiveRoute(id as AppRoute)}
            />
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact EN / मराठी switcher */}
            <div className="hidden sm:flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors ${
                  language === 'en' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#475569]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('mr')}
                className={`px-2 py-1 rounded-md text-xs font-semibold font-devanagari transition-colors ${
                  language === 'mr' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#475569]'
                }`}
              >
                मराठी
              </button>
            </div>

            {currentUser ? (
              <>
                <div className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-xs font-semibold text-[#0F172A]">
                  <User className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>
                    {ROLE_SHORT[currentUser.role]} • {currentUser.region}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoute('login')}
                  className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs sm:text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  Switch Role
                </button>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign Out"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setActiveRoute('login')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                <User className="w-4 h-4" />
                <span>{language === 'en' ? 'Portal Sign In' : 'पोर्टल लॉगिन'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile/Tablet scrollable nav */}
        <div className="lg:hidden border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {visibleTabs.map((tab) => {
            const active = activeRoute === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveRoute(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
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
        <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-4 sm:px-6 py-2">
          <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-[#475569]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <p className="leading-snug">
              {language === 'en' ? (
                <>
                  <strong className="font-semibold text-[#0F172A]">Decision support only</strong> — does not prove legal ownership, approve/reject relief, or calculate payouts. Authorised officer decides.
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
            <span>INDIA FLOODS &amp; AGRICULTURAL FIRES • SENTINEL-1/2 + BHUVAN + NASA FIRMS</span>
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

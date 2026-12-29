import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  MapPin,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AttestPage } from './AttestPage';

type FarmerTab = 'status' | 'attest';

const FARMER_COPY = {
  en: {
    badge: 'FARMER & FIELD VOLUNTEER PORTAL',
    heading: 'Your Claim Reconstruction Progress',
    sub: 'Clear status of your flood claim record — with no confusing jargon or automatic rejection.',
    tabStatus: '1. My Claim & Status (CLM-009)',
    tabAttest: '2. Submit Witness Attestation',
    claimLabel: 'Active Flood Claim',
    plotLine: 'Sina Kolegaon • 1.17 ha Tur (Pigeon Pea) • Tenant Farmer',
    progressLabel: 'Evidence Collected',
    verifiedHeading: 'What Is Already Confirmed',
    missingHeading: 'What Is Still Needed',
    missingLeaseNote:
      'Your written lease paper is missing. BIFROST keeps your file active using neighbour & official witnesses instead of rejecting it.',
    btnWitness: 'Complete Neighbour #2 Statement (Code 482916)',
    btnWitnessDone: 'Neighbour #2 Witness Recorded — View Attestation Page',
    btnIntake: 'Help a Phone-Less Neighbour (Assisted Intake)',
    verifiedItems: [
      'Your farmer details and consent are recorded.',
      'Your 1.17 ha field boundary near Sina River is mapped.',
      'Pre-flood crop growth confirmed from clear satellite passes (cloudy August dates skipped safely).',
      'Floodwater detected across 68.1% of the plot on 30 Sep 2025.',
      'Circle Officer visit and Neighbour #1 statement are verified.',
    ],
  },
  mr: {
    badge: 'शेतकरी व ग्रामसेवक मदत कक्ष',
    heading: 'तुमच्या दाव्याची सद्यस्थिती',
    sub: 'तुमच्या पूरग्रस्तांच्या पुराव्यांची सोपी माहिती — कागदपत्रे नसल्यासही दावा थेट नाकारला जात नाही.',
    tabStatus: '१. माझा दावा व स्थिती (CLM-009)',
    tabAttest: '२. साक्षीदार जबाब नोंदवा',
    claimLabel: 'सक्रिय पूर दावा',
    plotLine: 'सीना कोळेगाव • १.१७ हेक्टर तूर • कुळ / भाडेपट्टी शेतकरी',
    progressLabel: 'गोळा झालेले पुरावे',
    verifiedHeading: 'आधीच पूर्ण झालेले पुरावे',
    missingHeading: 'अजून आवश्यक असलेली माहिती',
    missingLeaseNote:
      'लेखी भाडेकरार कागद नसला तरी तुमचा दावा बंद होत नाही — शेजारी व अधिकाऱ्यांच्या साक्षीने फाईल पुढे जाते.',
    btnWitness: 'शेजारी #२ साक्ष पूर्ण करा (कोड 482916)',
    btnWitnessDone: 'शेजारी #२ साक्ष नोंदली गेली — साक्ष पान पहा',
    btnIntake: 'मोबाईल नसलेल्या शेजाऱ्याची नवीन नोंदणी करा (/intake)',
    verifiedItems: [
      'तुमची ओळख व संमती नोंदवली गेली आहे.',
      'सीना नदीजवळील १.१७ हेक्टर शेताची सीमा नकाशावर नोंदवली आहे.',
      'पुरापूर्वी शेतात पीक असल्याचा उपग्रह पुरावा उपलब्ध आहे (ऑगस्टच्या ढगाळ दिवसांना शून्य मानलेले नाही).',
      '३० सप्टेंबर २०२५ रोजी शेताच्या ६८.१% भागावर पूरपाणी दिसले आहे.',
      'सर्कल अधिकारी भेट आणि शेजारी #१ साक्ष पूर्ण झाली आहे.',
    ],
  },
};

export function FarmerPortal() {
  const {
    claims,
    invites,
    language,
    setLanguage,
    setActiveRoute,
    setActiveInviteCode,
  } = useApp();

  const [tab, setTab] = useState<FarmerTab>('status');

  const t = FARMER_COPY[language];
  const flagshipClaim = claims.find((c) => c.id === 'CLM-009') ?? claims[0];
  const pendingNeighbourInvite = invites.find(
    (inv) => inv.claimId === flagshipClaim.id && inv.role === 'neighbour' && !inv.consumed
  );

  const missingNeighbourTwo = flagshipClaim.attestations.filter((a) => a.role === 'neighbour').length < 2;
  const missingTenure = flagshipClaim.evidence.tenure !== 'present';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Portal Header + Bilingual Toggle */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 font-mono text-[11px] font-semibold text-[#D97706]">
            <Users className="w-3.5 h-3.5" />
            <span>{t.badge}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
            {t.heading}
          </h1>
          <p className="text-xs text-[#475569]">{t.sub}</p>
        </div>

        <div className="flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              language === 'en' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('mr')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-devanagari transition-colors ${
              language === 'mr' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
            }`}
          >
            मराठी
          </button>
        </div>
      </div>

      {/* 2-Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          type="button"
          onClick={() => setTab('status')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            tab === 'status'
              ? 'bg-[#0F172A] text-white'
              : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]'
          }`}
        >
          {t.tabStatus}
        </button>
        <button
          type="button"
          onClick={() => setTab('attest')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            tab === 'attest'
              ? 'bg-[#0F172A] text-white'
              : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]'
          }`}
        >
          {t.tabAttest}
        </button>
      </div>

      {tab === 'status' ? (
        <div className="space-y-5">
          {/* Plain-Language Claim Summary Card */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div className="space-y-1">
                <div className="font-mono text-[11px] font-semibold text-[#475569] uppercase">
                  {t.claimLabel} • {flagshipClaim.id}
                </div>
                <div className="font-display text-lg font-bold text-[#0F172A]">
                  {flagshipClaim.claimantLabel}
                </div>
                <div className="text-xs text-[#475569] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                  <span>{t.plotLine}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center min-w-[140px]">
                <div className="font-mono text-[10px] font-semibold uppercase text-[#475569]">
                  {t.progressLabel}
                </div>
                <div className="font-display text-3xl font-extrabold text-[#059669]">
                  {flagshipClaim.scoreResult.score}%
                </div>
                <div className="font-mono text-[10px] font-semibold text-[#0F172A]">
                  {flagshipClaim.scoreResult.band}
                </div>
              </div>
            </div>

            {flagshipClaim.decisionOutcome && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#0F172A] space-y-1">
                <div className="font-semibold text-[#059669] flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  <span>Officer Decision Recorded: {flagshipClaim.decisionOutcome}</span>
                </div>
                <p className="text-[#475569]">{flagshipClaim.decisionReason}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* What is Verified */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                <h2 className="font-display text-sm font-bold text-[#059669] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.verifiedHeading}</span>
                </h2>
                <ul className="space-y-2 text-xs text-[#0F172A]">
                  {t.verifiedItems.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* What is Missing */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                <h2 className="font-display text-sm font-bold text-[#D97706] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{t.missingHeading}</span>
                </h2>

                <ul className="space-y-2.5 text-xs text-[#0F172A]">
                  {missingNeighbourTwo ? (
                    <li className="p-2.5 rounded-lg bg-white border border-amber-200">
                      <div className="font-semibold">
                        {language === 'en'
                          ? 'Neighbour #2 Witness Statement (Pending)'
                          : 'शेजारी #२ साक्षीदार जबाब (बाकी आहे)'}
                      </div>
                      <div className="text-[11px] text-[#475569] mt-0.5 font-mono">
                        Code: {pendingNeighbourInvite?.code ?? '482916'}
                      </div>
                    </li>
                  ) : (
                    <li className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[#059669] font-semibold">
                      {language === 'en'
                        ? 'Neighbour #2 Witness Statement completed!'
                        : 'शेजारी #२ साक्षीदार जबाब पूर्ण झाला!'}
                    </li>
                  )}

                  {missingTenure && (
                    <li className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="font-semibold">
                        {language === 'en'
                          ? 'Formal Lease / Tenure Paper (Optional)'
                          : 'लेखी भाडेकरार कागदपत्र (ऐच्छिक)'}
                      </div>
                      <p className="text-[11px] text-[#475569] mt-0.5 leading-snug">
                        {t.missingLeaseNote}
                      </p>
                    </li>
                  )}
                </ul>
              </div>
            </div>

            {/* Direct Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (pendingNeighbourInvite) {
                    setActiveInviteCode(pendingNeighbourInvite.code);
                  }
                  setTab('attest');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
              >
                <span>{missingNeighbourTwo ? t.btnWitness : t.btnWitnessDone}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveRoute('intake')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{t.btnIntake}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <AttestPage embedded />
      )}
    </div>
  );
}

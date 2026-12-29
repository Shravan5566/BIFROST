import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

const COPY = {
  en: {
    header: 'Witness Statement & Attestation',
    sub: 'Bilingual community verification form — logged directly to SHA-256 ledger',
    demoBadge: 'CLM-009 Demo Code: 482916',
    codeLabel: '6-Digit Single-Use Verification Code',
    autoFill: 'Fill Pending Code',
    usedTitle: 'One-Time Link Already Used',
    usedBody:
      'This single-use witness token has already been consumed and sealed into the SHA-256 ledger.',
    q1: '1. Your Name (Synthetic)',
    q2: '2. How do you know this field?',
    q2Opts: ['Adjacent Plot Neighbour', 'Village Official / Talathi', 'Co-Villager'],
    q3: '3. Crop before the flood?',
    q4: '4. What did you observe?',
    q5: '5. Are you a close relative of the claimant?',
    yes: 'Yes',
    no: 'No',
    consent: 'I confirm this witness statement is true to my direct observation.',
    submit: 'Submit Witness Statement',
    invalidErr:
      'Code not found. Enter a valid 6-digit single-use code or generate invites in Field Intake.',
    sodErr: 'Separation-of-duties blocked: claimant or intake volunteer cannot attest here.',
  },
  mr: {
    header: 'आपण साक्ष देत आहात / Witness Statement',
    sub: 'ग्रामीण साक्ष नोंदणी फॉर्म — SHA-256 नोंदीत सुरक्षित (मराठी / English)',
    demoBadge: 'CLM-009 Demo Code: 482916',
    codeLabel: '६-अंकी एक-वेळ पडताळणी कोड',
    autoFill: 'कोड भरा',
    usedTitle: 'One-Time Link Already Used',
    usedBody:
      'हा एक-वेळ साक्ष कोड आधीच वापरला गेला आहे आणि SHA-256 नोंदीत सुरक्षित आहे.',
    q1: '१. तुमचे नाव (कृत्रिम)',
    q2: '२. तुम्हाला हे शेत कसे माहित आहे?',
    q2Opts: ['शेजारील शेतकरी', 'ग्राम अधिकारी / तलाठी', 'गावकरी'],
    q3: '३. पुरापूर्वी कोणते पीक होते?',
    q4: '४. तुम्ही प्रत्यक्ष काय पाहिले?',
    q5: '५. तुम्ही दावेदाराचे जवळचे नातेवाईक आहात का?',
    yes: 'होय',
    no: 'नाही',
    consent: 'मी माझ्या प्रत्यक्ष निरीक्षणावरून ही साक्ष खरी असल्याचे प्रमाणित करतो.',
    submit: 'साक्ष नोंदवा (Submit)',
    invalidErr: 'कोड सापडला नाही. कृपया वैध ६-अंकी कोड भरा.',
    sodErr: 'कर्तव्य-विभाजन नियम: दावेदार किंवा स्वयंसेवक स्वतः साक्ष देऊ शकत नाही.',
  },
};

export function AttestPage({ embedded = false }: { embedded?: boolean }) {
  const { invites, activeInviteCode, consumeInvite, claims } = useApp();

  const [lang, setLang] = useState<'mr' | 'en'>('mr');
  const [code, setCode] = useState<string>(activeInviteCode || '482916');
  const [name, setName] = useState('Neighbour Witness 2 (Synthetic)');
  const [relation, setRelation] = useState('Adjacent Plot Neighbour');
  const [cropSeen, setCropSeen] = useState('Tur (Pigeon Pea)');
  const [observation, setObservation] = useState(
    'Standing floodwater from Sina River observed on Sep 30; crop submerged.'
  );
  const [isRelative, setIsRelative] = useState<'No' | 'Yes'>('No');
  const [consent, setConsent] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<{
    claimId: string;
    score: number;
  } | null>(null);

  useEffect(() => {
    if (activeInviteCode) {
      setCode(activeInviteCode);
    }
  }, [activeInviteCode]);

  const t = COPY[lang];
  const matchedInvite = invites.find((inv) => inv.code === code.trim());
  const isConsumed = matchedInvite?.consumed ?? false;

  const handleAutoFill = () => {
    const openInv = invites.find((inv) => !inv.consumed) ?? invites[0];
    if (openInv) {
      setCode(openInv.code);
      setErrorMsg(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!consent) return;

    const result = await consumeInvite(code, {
      name,
      maskedPhone: '+91 97XXX XX502',
      note: `${relation} • Crop: ${cropSeen} • Relative: ${isRelative} • ${observation}`,
    });

    if (!result.ok) {
      if (result.reason === 'invalid') setErrorMsg(t.invalidErr);
      else if (result.reason === 'separation_of_duties') setErrorMsg(t.sodErr);
      return;
    }

    const currentClaim = claims.find((c) => c.id === result.claimId);
    const liveScore = currentClaim
      ? Math.min(100, currentClaim.scoreResult.score + 5)
      : 85;
    setSubmittedNotice({
      claimId: result.claimId,
      score: liveScore,
    });
  };

  return (
    <div
      className={
        embedded
          ? 'bg-[#F8FAFC] rounded-2xl p-4 sm:p-6 border border-[#E2E8F0]'
          : 'bg-[#F8FAFC] rounded-2xl p-4 sm:p-8 border border-[#E2E8F0]'
      }
    >
      <div className="max-w-2xl mx-auto space-y-4">
        {submittedNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-bold text-[#0F172A]">
                Attestation Sealed to SHA-256 Ledger
              </div>
              <div className="text-[#475569] mt-0.5">
                {submittedNotice.claimId} evidence score updated live (~{submittedNotice.score}%).
                Single-use token is now permanently locked.
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7 shadow-xs space-y-5">
          {/* Header + Bilingual Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div>
              <h1 className="font-display text-xl font-bold text-[#0F172A] leading-snug">
                {t.header}
              </h1>
              <p className="text-xs text-[#475569] mt-0.5">{t.sub}</p>
            </div>

            <div className="flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 shrink-0 self-start">
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-devanagari transition-colors ${
                  lang === 'mr' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  lang === 'en' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* 6-Digit Code Entry */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="attest-code"
                className="text-xs font-bold text-[#0F172A]"
              >
                {t.codeLabel}
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCode('482916');
                    setErrorMsg(null);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
                >
                  {t.demoBadge}
                </button>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-semibold text-[#0284C7] hover:bg-sky-100"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t.autoFill}</span>
                </button>
              </div>
            </div>

            <input
              id="attest-code"
              type="text"
              maxLength={6}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setErrorMsg(null);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-lg font-extrabold tracking-[0.3em] text-center text-[#0F172A] focus:bg-white focus:border-[#0284C7] focus:outline-none"
            />
          </div>

          {/* Consumed Token Lockout vs Active Form */}
          {isConsumed ? (
            <div className="p-6 rounded-xl border border-amber-200 bg-amber-50/70 text-center space-y-2">
              <Lock className="w-7 h-7 text-[#D97706] mx-auto" />
              <div className="font-display font-bold text-base text-[#0F172A]">
                {t.usedTitle}
              </div>
              <p className="text-xs text-[#475569] leading-relaxed max-w-md mx-auto">
                {t.usedBody}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    {t.q1}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E2E8F0] text-sm text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    {t.q2}
                  </label>
                  <select
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  >
                    {t.q2Opts.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  {t.q3}
                </label>
                <input
                  type="text"
                  required
                  value={cropSeen}
                  onChange={(e) => setCropSeen(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E2E8F0] text-sm text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  {t.q4}
                </label>
                <textarea
                  rows={3}
                  required
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  {t.q5}
                </span>
                <div className="grid grid-cols-2 gap-3 max-w-xs">
                  {(['No', 'Yes'] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setIsRelative(val)}
                      className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                        isRelative === val
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                      }`}
                    >
                      {val === 'Yes' ? t.yes : t.no}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded"
                />
                <span>{t.consent}</span>
              </label>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!consent}
                className="w-full min-h-[48px] rounded-xl bg-[#059669] text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-40 transition-colors"
              >
                {t.submit}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

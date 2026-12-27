import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { getInviteInfo, submitAttestation, type InviteInfo } from '../lib/api';
import { useApp } from '../context/AppContext';

const COPY = {
  en: {
    title: 'Witness Statement',
    sub: 'High-contrast daylight rural attestation',
    tokenLabel: 'Invite Token',
    loadToken: 'Load Invite',
    code: '6-Digit Verification Code',
    name: 'Your Name (Synthetic)',
    phone: 'Phone Number (hashed, never stored raw)',
    relation: 'How you know this field',
    crop: 'Crop before flood',
    obs: 'What did you observe?',
    rel: 'Are you a close relative of the claimant?',
    agrees: 'Do you confirm the claim details are accurate?',
    yes: 'Yes',
    no: 'No',
    consent: 'I confirm this witness statement is true to my direct observation.',
    submit: 'Submit Witness Statement',
    usedTitle: 'One-Time Link Already Used',
    usedBody: 'This single-use invite token has already been consumed.',
    expiredTitle: 'Invite Expired',
    expiredBody: 'This 72-hour witness invite has expired.',
  },
  mr: {
    title: 'आपण साक्ष देत आहात',
    sub: 'ग्रामीण मोबाईल साक्ष नोंदणी (मराठी / English)',
    tokenLabel: 'निमंत्रण टोकन',
    loadToken: 'तपासा',
    code: '६-अंकी पडताळणी कोड',
    name: 'तुमचे नाव (कृत्रिम)',
    phone: 'फोन नंबर (हॅश केलेला)',
    relation: 'तुम्हाला हे शेत कसे माहित आहे?',
    crop: 'पुरापूर्वी कोणते पीक होते?',
    obs: 'तुम्ही प्रत्यक्ष काय पाहिले?',
    rel: 'तुम्ही दावेदाराचे जवळचे नातेवाईक आहात का?',
    agrees: 'दाव्यातील माहिती बरोबर असल्याची खात्री देता का?',
    yes: 'होय',
    no: 'नाही',
    consent: 'मी माझ्या प्रत्यक्ष निरीक्षणावरून ही साक्ष खरी असल्याचे प्रमाणित करतो.',
    submit: 'साक्ष नोंदवा (Submit)',
    usedTitle: 'One-Time Link Already Used',
    usedBody: 'हा एक-वेळ साक्ष कोड आधीच वापरला गेला आहे.',
    expiredTitle: 'Invite Expired',
    expiredBody: 'या निमंत्रणाची ७२ तासांची मुदत संपली आहे.',
  },
};

export function MobileAttest() {
  const { attestToken, openAttest, openClaim } = useApp();

  const [lang, setLang] = useState<'mr' | 'en'>('mr');
  const [tokenInput, setTokenInput] = useState<string>(attestToken ?? '');
  const [inviteInfo, setInviteInfo] = useState<InviteInfo | null>(null);
  const [loadingInvite, setLoadingInvite] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [attesterName, setAttesterName] = useState('Neighbour Witness (Synthetic)');
  const [phone, setPhone] = useState('+91-9800000901');
  const [relationship, setRelationship] = useState('Adjacent Plot Neighbour');
  const [cropBefore, setCropBefore] = useState('Soybean');
  const [observation, setObservation] = useState(
    'Standing floodwater observed across the plot on 24 Sep 2025.'
  );
  const [isRelative, setIsRelative] = useState<boolean>(false);
  const [agrees, setAgrees] = useState<boolean>(true);
  const [consent, setConsent] = useState<boolean>(true);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] = useState<{
    claim_id: string;
    claim_code: string;
    completeness: number;
    band: string;
  } | null>(null);

  const fetchToken = async (tok: string) => {
    const clean = tok.trim();
    if (!clean) return;
    setLoadingInvite(true);
    setError(null);
    setSubmittedResult(null);
    try {
      const info = await getInviteInfo(clean);
      setInviteInfo(info);
    } catch (err) {
      setInviteInfo(null);
      setError(err instanceof Error ? err.message : 'Failed to load invite token.');
    } finally {
      setLoadingInvite(false);
    }
  };

  useEffect(() => {
    if (attestToken) {
      setTokenInput(attestToken);
      fetchToken(attestToken);
    }
  }, [attestToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim() || !consent) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitAttestation(tokenInput.trim(), {
        code: code.trim(),
        attester_name: attesterName.trim(),
        phone: phone.trim(),
        relationship: relationship.trim(),
        crop_before: cropBefore.trim(),
        observation: observation.trim(),
        is_relative: isRelative,
        agrees,
        assisted_entry: false,
      });
      setSubmittedResult({
        claim_id: res.claim_id,
        claim_code: res.claim_code,
        completeness: res.score_detail.completeness,
        band: res.score_detail.band,
      });
      setInviteInfo((prev) => (prev ? { ...prev, valid: false, used: true } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit attestation.');
    } finally {
      setSubmitting(false);
    }
  };

  const t = COPY[lang];

  return (
    <div className="max-w-md mx-auto">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        {/* Header + Bilingual Toggle */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <h1 className="font-display text-lg font-bold text-[#0F172A]">{t.title}</h1>
            <p className="text-[11px] text-[#475569]">{t.sub}</p>
          </div>
          <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang('mr')}
              className={`px-2.5 py-1 rounded text-xs font-bold font-devanagari ${
                lang === 'mr' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
              }`}
            >
              मराठी
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                lang === 'en' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Token Input Bar */}
        <div className="space-y-1.5 text-xs">
          <label className="block font-bold text-[#0F172A]">{t.tokenLabel}</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste invite token from Claim Detail or Intake..."
              className="flex-1 px-3 py-2 rounded-lg border border-[#E2E8F0] font-mono text-xs"
            />
            <button
              type="button"
              disabled={loadingInvite || !tokenInput.trim()}
              onClick={() => openAttest(tokenInput.trim())}
              className="px-3 py-2 rounded-lg bg-[#0F172A] text-white font-semibold disabled:opacity-40"
            >
              {loadingInvite ? '...' : t.loadToken}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {submittedResult && (
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 space-y-2 text-xs">
            <div className="font-bold text-[#059669] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Attestation Recorded for {submittedResult.claim_code}</span>
            </div>
            <div className="text-[#0F172A]">
              Updated Score: <strong>{submittedResult.completeness}%</strong> ({submittedResult.band})
            </div>
            <button
              type="button"
              onClick={() => openClaim(submittedResult.claim_id)}
              className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold"
            >
              View Claim Detail →
            </button>
          </div>
        )}

        {inviteInfo && (
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-0.5">
            <div className="font-semibold text-[#0F172A]">
              {inviteInfo.claim_code} • {inviteInfo.farmer_display}
            </div>
            <div className="text-[#475569]">
              {inviteInfo.event_title} ({inviteInfo.district}) • Role:{' '}
              <strong className="uppercase font-mono">{inviteInfo.role}</strong>
            </div>
          </div>
        )}

        {inviteInfo && inviteInfo.used && !submittedResult && (
          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-center space-y-1.5">
            <Lock className="w-6 h-6 text-[#D97706] mx-auto" />
            <div className="font-bold text-sm text-[#0F172A]">{t.usedTitle}</div>
            <p className="text-xs text-[#475569]">{t.usedBody}</p>
          </div>
        )}

        {inviteInfo && !inviteInfo.used && inviteInfo.expired && (
          <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-center space-y-1.5">
            <Lock className="w-6 h-6 text-[#DC2626] mx-auto" />
            <div className="font-bold text-sm text-[#0F172A]">{t.expiredTitle}</div>
            <p className="text-xs text-[#475569]">{t.expiredBody}</p>
          </div>
        )}

        {inviteInfo && inviteInfo.valid && (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-[#0F172A] mb-1">{t.code}</label>
              <input
                type="text"
                required
                maxLength={6}
                minLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="000000"
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#E2E8F0] font-mono text-base font-bold tracking-widest text-center"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F172A] mb-1">{t.name}</label>
              <input
                type="text"
                required
                value={attesterName}
                onChange={(e) => setAttesterName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F172A] mb-1">{t.phone}</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#E2E8F0] font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F172A] mb-1">{t.relation}</label>
              <input
                type="text"
                required
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F172A] mb-1">{t.crop}</label>
              <input
                type="text"
                required
                value={cropBefore}
                onChange={(e) => setCropBefore(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F172A] mb-1">{t.obs}</label>
              <textarea
                rows={2}
                required
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block font-bold text-[#0F172A] mb-1">{t.rel}</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsRelative(false)}
                    className={`min-h-[42px] rounded-lg border font-bold ${
                      !isRelative ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-[#F8FAFC]'
                    }`}
                  >
                    {t.no}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRelative(true)}
                    className={`min-h-[42px] rounded-lg border font-bold ${
                      isRelative ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-[#F8FAFC]'
                    }`}
                  >
                    {t.yes}
                  </button>
                </div>
              </div>

              <div>
                <span className="block font-bold text-[#0F172A] mb-1">{t.agrees}</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAgrees(true)}
                    className={`min-h-[42px] rounded-lg border font-bold ${
                      agrees ? 'bg-[#059669] text-white border-[#059669]' : 'bg-[#F8FAFC]'
                    }`}
                  >
                    {t.yes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgrees(false)}
                    className={`min-h-[42px] rounded-lg border font-bold ${
                      !agrees ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-[#F8FAFC]'
                    }`}
                  >
                    {t.no}
                  </button>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>{t.consent}</span>
            </label>

            <button
              type="submit"
              disabled={!consent || submitting}
              className="w-full min-h-[48px] rounded-lg bg-[#059669] text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-40"
            >
              {submitting ? 'Submitting...' : t.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

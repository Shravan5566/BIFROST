import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface DemoScene {
  id: number;
  chipLabel: string;
  title: string;
  narration: string;
  durationMs: number;
}

const SCENES: DemoScene[] = [
  {
    id: 0,
    chipLabel: '1. Tenant Gap',
    title: 'Field-Help Queue — Protecting Undocumented Tenants',
    narration:
      'CLM-022 (30%, verbal lease, no papers) is routed to Field-Help by longest wait time — BIFROST never auto-rejects low-paper farmers.',
    durationMs: 8000,
  },
  {
    id: 1,
    chipLabel: '2. Satellite Scan',
    title: 'CLM-009 Workbench — Split-Scan & Cloud-Masked NDVI',
    narration:
      'Sweeping Before/After Sentinel-2 NDVI vs. Sentinel-1 SAR (74% water share), showing August cloud gaps honestly as null & opening Rule Weight Tuner.',
    durationMs: 10000,
  },
  {
    id: 2,
    chipLabel: '3. Marathi Attest',
    title: 'Live Incoming Marathi Neighbour Attestation',
    narration:
      'Neighbour 2 submits a Marathi witness statement — updating live completeness and appending a SHA-256 ledger block.',
    durationMs: 9000,
  },
  {
    id: 3,
    chipLabel: '4. Sealed PDF',
    title: 'Sealed Draft Claim Packet (PDF + QR)',
    narration:
      'Sealing the Draft Claim Packet embeds a scannable QR code, Packet SHA-256, and Ledger Head for the authorised officer.',
    durationMs: 8000,
  },
  {
    id: 4,
    chipLabel: '5. Tamper Catch',
    title: 'QR Verify — Live Insider DB Tamper Detection',
    narration:
      'Pausing on Green Verified, then mutating Row #2 silently — verifyChain() catches the exact broken hash immediately.',
    durationMs: 10000,
  },
];

export function DemoDirector() {
  const {
    demoOpen,
    setDemoOpen,
    setActiveRoute,
    setSelectedClaimId,
    addAttestation,
    tamperClaimLedger,
    restoreClaimLedger,
    resetWeights,
  } = useApp();

  const [autoPlaying, setAutoPlaying] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [attestToast, setAttestToast] = useState(false);

  const runScene = async (idx: number) => {
    setSceneIdx(idx);
    // Close any open seal preview when moving away
    if (idx !== 3) {
      window.dispatchEvent(new CustomEvent('bifrost:open-seal-preview', { detail: { open: false } }));
    }

    if (idx === 0) {
      setSelectedClaimId('CLM-022');
      setActiveRoute('queues');
    } else if (idx === 1) {
      setSelectedClaimId('CLM-009');
      setActiveRoute('workbench');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('bifrost:split-sweep'));
        window.dispatchEvent(new CustomEvent('bifrost:open-tuner', { detail: { open: true } }));
      }, 350);
    } else if (idx === 2) {
      setSelectedClaimId('CLM-009');
      setActiveRoute('workbench');
      window.dispatchEvent(new CustomEvent('bifrost:open-tuner', { detail: { open: false } }));
      await addAttestation('CLM-009', {
        id: `ATT-DEMO-${Date.now()}`,
        role: 'neighbour',
        name: 'Neighbour Witness 2 (Marathi • Synthetic)',
        maskedPhone: '+91 97XXX XX882',
        timestamp: new Date().toISOString(),
        status: 'verified',
        note: 'सीना नदीच्या पुराचे पाणी २४ सप्टेंबर रोजी शेतात होते.',
      });
      setAttestToast(true);
      setTimeout(() => setAttestToast(false), 4500);
    } else if (idx === 3) {
      setSelectedClaimId('CLM-009');
      setActiveRoute('workbench');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('bifrost:open-seal-preview', { detail: { open: true } }));
      }, 300);
    } else if (idx === 4) {
      setSelectedClaimId('CLM-009');
      await restoreClaimLedger('CLM-009');
      setActiveRoute('verify');
      setTimeout(async () => {
        await tamperClaimLedger(
          'CLM-009',
          1,
          '[DEMO TAMPER] Altered SAR water share from 74% to 12% without re-hashing'
        );
      }, 1600);
    }
  };

  useEffect(() => {
    if (!demoOpen || !autoPlaying) return;
    const timer = setTimeout(() => {
      if (sceneIdx < SCENES.length - 1) {
        runScene(sceneIdx + 1);
      } else {
        setAutoPlaying(false);
      }
    }, SCENES[sceneIdx].durationMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoOpen, autoPlaying, sceneIdx]);

  const handleResetCleanDemo = async () => {
    setAutoPlaying(false);
    setAttestToast(false);
    resetWeights();
    await restoreClaimLedger('CLM-009');
    window.dispatchEvent(new CustomEvent('bifrost:open-seal-preview', { detail: { open: false } }));
    window.dispatchEvent(new CustomEvent('bifrost:open-tuner', { detail: { open: false } }));
    setSelectedClaimId('CLM-009');
    setActiveRoute('overview');
    setSceneIdx(0);
  };

  const current = SCENES[sceneIdx];

  return (
    <>
      {/* Live Marathi Neighbour Attestation Toast */}
      <AnimatePresence>
        {attestToast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-24 right-4 z-[60] max-w-sm rounded-xl border border-emerald-200 bg-white p-3.5 shadow-xl flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-display font-bold text-[#0F172A] font-devanagari">
                शेजारी साक्ष प्राप्त / Neighbour 2 Attestation Verified
              </div>
              <div className="text-[#059669] font-mono font-semibold mt-0.5">
                +5% Completeness • Sealed to SHA-256
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Pill when closed */}
      {!demoOpen && (
        <button
          type="button"
          onClick={() => setDemoOpen(true)}
          className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#E2E8F0] shadow-lg text-xs font-semibold text-[#0F172A] hover:shadow-xl transition-all"
        >
          <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
          <span>Demo Mode: Ready</span>
        </button>
      )}

      {/* Floating "Live Demo Showup" Director Dock */}
      <AnimatePresence>
        {demoOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 sm:w-[680px] z-50 rounded-2xl border border-[#E2E8F0] bg-white/95 backdrop-blur shadow-2xl overflow-hidden"
          >
            <div className="h-1 w-full bifrost-spectral-bar" />

            <div className="p-4 space-y-3">
              {/* Top Row: Title & Playback Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0284C7]" />
                  <span className="font-display font-bold text-xs sm:text-sm text-[#0F172A]">
                    Live Demo Showup Director
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">
                    Step {sceneIdx + 1}/{SCENES.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!autoPlaying) {
                        setAutoPlaying(true);
                        runScene(sceneIdx);
                      } else {
                        setAutoPlaying(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800"
                  >
                    {autoPlaying ? (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-white" />
                        <span>Auto-Play (~45s)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => runScene((sceneIdx + 1) % SCENES.length)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <FastForward className="w-3 h-3" />
                    <span>Next</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetCleanDemo}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Clean Demo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      setDemoOpen(false);
                    }}
                    aria-label="Exit demo director"
                    className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Presenter Narration Banner */}
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-display font-bold text-xs text-[#0F172A]">{current.title}</div>
                <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">{current.narration}</p>
              </div>

              {/* Manual 5-Step Judge Jump Bar */}
              <div className="flex flex-wrap items-center gap-1.5">
                {SCENES.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      runScene(idx);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-colors ${
                      sceneIdx === idx
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {sc.chipLabel}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

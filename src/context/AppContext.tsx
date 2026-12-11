import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SYNTHETIC_SOLAPUR_CLAIMS,
  type AttestationRecord,
  type SyntheticClaim,
} from '../data/syntheticSolapur';
import {
  appendEvent,
  tamperRow,
  verifyChain,
  type ChainVerificationResult,
  type LedgerEntry,
  type LedgerPayload,
} from '../lib/ledger';
import {
  DEFAULT_WEIGHTS,
  scoreClaim,
  type BlockingFlag,
  type ClaimScoreResult,
  type EvidenceKey,
  type EvidenceState,
  type WeightMap,
} from '../lib/scoring';

export type AppRoute = 'overview' | 'queues' | 'workbench' | 'intake' | 'attest' | 'verify';
export type Language = 'en' | 'mr';
export type FontScale = 'sm' | 'md' | 'lg';

export interface EnrichedClaim extends SyntheticClaim {
  scoreResult: ClaimScoreResult;
}

export interface WitnessInvite {
  id: string;
  claimId: string;
  role: 'neighbour' | 'officer';
  label: string;
  code: string;
  expiresAt: string;
  consumed: boolean;
  consumedAt?: string;
  claimantLabel: string;
  volunteerName?: string;
}

interface AppContextValue {
  claims: EnrichedClaim[];
  selectedClaimId: string;
  selectedClaim: EnrichedClaim;
  setSelectedClaimId: (id: string) => void;
  activeRoute: AppRoute;
  setActiveRoute: (route: AppRoute) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  customWeights: WeightMap;
  setCustomWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  resetWeights: () => void;
  ledgers: Record<string, LedgerEntry[]>;
  verifications: Record<string, ChainVerificationResult>;
  ledgersReady: boolean;
  demoOpen: boolean;
  setDemoOpen: (open: boolean) => void;
  metricsOpen: boolean;
  setMetricsOpen: (open: boolean) => void;
  updateEvidence: (
    claimId: string,
    key: EvidenceKey,
    state: EvidenceState,
    actor?: string
  ) => Promise<void>;
  addAttestation: (claimId: string, attestation: AttestationRecord) => Promise<void>;
  toggleBlockingFlag: (claimId: string, flag: BlockingFlag) => Promise<void>;
  addFieldClaim: (claim: SyntheticClaim) => Promise<void>;
  appendLedgerEvent: (claimId: string, payload: Omit<LedgerPayload, 'claimId' | 'timestamp'>) => Promise<void>;
  tamperClaimLedger: (claimId: string, rowIndex: number, summaryPatch: string) => Promise<void>;
  restoreClaimLedger: (claimId: string) => Promise<void>;
  invites: WitnessInvite[];
  activeInviteCode: string;
  setActiveInviteCode: (code: string) => void;
  registerInvites: (newInvites: WitnessInvite[]) => void;
  consumeInvite: (
    code: string,
    attestation: Omit<AttestationRecord, 'id' | 'timestamp' | 'role' | 'status'>
  ) => Promise<{ ok: true; claimId: string } | { ok: false; reason: 'invalid' | 'already_used' | 'separation_of_duties' }>;
}

const AppContext = createContext<AppContextValue | null>(null);

async function buildInitialLedgerForClaim(claim: SyntheticClaim): Promise<LedgerEntry[]> {
  let chain: LedgerEntry[] = [];
  chain = await appendEvent(chain, {
    claimId: claim.id,
    eventType: 'CLAIM_INITIALIZED',
    actor: 'BIFROST-INTAKE',
    summary: `Initialized synthetic dossier for ${claim.claimantLabel} (${claim.village}, ${claim.areaHectares} ha ${claim.crop})`,
    timestamp: '2025-09-25T08:00:00Z',
    metadata: {
      centroid: claim.centroid,
      tenureType: claim.tenureType,
    },
  });

  if (claim.evidence.parcel !== 'missing') {
    chain = await appendEvent(chain, {
      claimId: claim.id,
      eventType: 'BOUNDARY_CAPTURED',
      actor: 'GEO-PARCEL-ENGINE',
      summary: `Captured parcel polygon (${claim.areaHectares} ha)${claim.overlapPct ? ` with ${claim.overlapPct}% overlap flag` : ''}`,
      timestamp: '2025-09-25T08:12:00Z',
      metadata: {
        overlapPct: claim.overlapPct ?? 0,
      },
    });
  }

  const latestPass = claim.sarPasses[claim.sarPasses.length - 1];
  if (latestPass) {
    chain = await appendEvent(chain, {
      claimId: claim.id,
      eventType: 'SAR_PASS_ATTACHED',
      actor: 'SENTINEL-1-SAR',
      summary: `Attached ${latestPass.passId} (${latestPass.date}): ${latestPass.waterSharePct}% SAR water share, ${latestPass.backscatterDb} dB`,
      timestamp: '2025-09-25T14:30:00Z',
      metadata: {
        passId: latestPass.passId,
        waterSharePct: latestPass.waterSharePct,
      },
    });
  }

  for (const att of claim.attestations) {
    chain = await appendEvent(chain, {
      claimId: claim.id,
      eventType: att.role === 'officer' ? 'OFFICER_ATTESTATION' : 'NEIGHBOUR_ATTESTATION',
      actor: att.name,
      summary: `${att.role.toUpperCase()} attestation (${att.status}): ${att.note}`,
      timestamp: att.timestamp,
      metadata: {
        attestationId: att.id,
      },
    });
  }

  return chain;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [rawClaims, setRawClaims] = useState<SyntheticClaim[]>(SYNTHETIC_SOLAPUR_CLAIMS);
  const [selectedClaimId, setSelectedClaimId] = useState<string>('CLM-009');
  const [activeRoute, setActiveRoute] = useState<AppRoute>('overview');
  const [language, setLanguage] = useState<Language>('en');
  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [customWeights, setCustomWeights] = useState<WeightMap>(DEFAULT_WEIGHTS);
  const [ledgers, setLedgers] = useState<Record<string, LedgerEntry[]>>({});
  const [verifications, setVerifications] = useState<Record<string, ChainVerificationResult>>({});
  const [ledgersReady, setLedgersReady] = useState<boolean>(false);
  const [demoOpen, setDemoOpen] = useState<boolean>(false);
  const [metricsOpen, setMetricsOpen] = useState<boolean>(false);
  const [invites, setInvites] = useState<WitnessInvite[]>([
    {
      id: 'INV-031-N2',
      claimId: 'CLM-031',
      role: 'neighbour',
      label: 'Neighbour Witness #2',
      code: '482915',
      expiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      consumed: false,
      claimantLabel: 'Farmer C (Synthetic)',
      volunteerName: 'Village Volunteer V. (Synthetic)',
    },
    {
      id: 'INV-031-OFF',
      claimId: 'CLM-031',
      role: 'officer',
      label: 'Village Official Attester',
      code: '739204',
      expiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      consumed: false,
      claimantLabel: 'Farmer C (Synthetic)',
      volunteerName: 'Village Volunteer V. (Synthetic)',
    },
  ]);
  const [activeInviteCode, setActiveInviteCode] = useState<string>('482915');

  // Sync root font size for A- / A / A+ accessibility scaler
  useEffect(() => {
    const px = fontScale === 'sm' ? '14px' : fontScale === 'lg' ? '18px' : '16px';
    document.documentElement.style.fontSize = px;
  }, [fontScale]);

  // Initialize real SHA-256 ledgers for every claim on mount
  useEffect(() => {
    let cancelled = false;
    async function initAllLedgers() {
      const nextLedgers: Record<string, LedgerEntry[]> = {};
      const nextVerifications: Record<string, ChainVerificationResult> = {};

      await Promise.all(
        SYNTHETIC_SOLAPUR_CLAIMS.map(async (claim) => {
          const chain = await buildInitialLedgerForClaim(claim);
          const check = await verifyChain(chain);
          nextLedgers[claim.id] = chain;
          nextVerifications[claim.id] = check;
        })
      );

      if (!cancelled) {
        setLedgers(nextLedgers);
        setVerifications(nextVerifications);
        setLedgersReady(true);
      }
    }
    initAllLedgers();
    return () => {
      cancelled = true;
    };
  }, []);

  const claims: EnrichedClaim[] = useMemo(() => {
    return rawClaims.map((claim) => ({
      ...claim,
      scoreResult: scoreClaim(claim.evidence, customWeights, claim.blockingFlags),
    }));
  }, [rawClaims, customWeights]);

  const selectedClaim = useMemo(() => {
    return claims.find((c) => c.id === selectedClaimId) ?? claims[0];
  }, [claims, selectedClaimId]);

  const resetWeights = useCallback(() => {
    setCustomWeights(DEFAULT_WEIGHTS);
  }, []);

  const appendLedgerEvent = useCallback(
    async (claimId: string, payload: Omit<LedgerPayload, 'claimId' | 'timestamp'>) => {
      const current = ledgers[claimId] ?? [];
      const nextChain = await appendEvent(current, {
        ...payload,
        claimId,
        timestamp: new Date().toISOString(),
      });
      const check = await verifyChain(nextChain);
      setLedgers((prev) => ({ ...prev, [claimId]: nextChain }));
      setVerifications((prev) => ({ ...prev, [claimId]: check }));
    },
    [ledgers]
  );

  const updateEvidence = useCallback(
    async (claimId: string, key: EvidenceKey, state: EvidenceState, actor = 'Officer Desk') => {
      setRawClaims((prev) =>
        prev.map((c) =>
          c.id === claimId
            ? {
                ...c,
                evidence: {
                  ...c.evidence,
                  [key]: state,
                },
              }
            : c
        )
      );
      await appendLedgerEvent(claimId, {
        eventType: 'EVIDENCE_UPDATED',
        actor,
        summary: `Updated evidence '${key}' to '${state}'`,
        metadata: { key, state },
      });
    },
    [appendLedgerEvent]
  );

  const addAttestation = useCallback(
    async (claimId: string, attestation: AttestationRecord) => {
      setRawClaims((prev) =>
        prev.map((c) => {
          if (c.id !== claimId) return c;
          const evKey: EvidenceKey =
            attestation.role === 'officer' ? 'officer_attest' : 'neighbour_attest';
          return {
            ...c,
            attestations: [...c.attestations, attestation],
            evidence: {
              ...c.evidence,
              [evKey]: attestation.status === 'verified' ? 'present' : 'partial',
            },
          };
        })
      );
      await appendLedgerEvent(claimId, {
        eventType:
          attestation.role === 'officer' ? 'OFFICER_ATTESTATION' : 'NEIGHBOUR_ATTESTATION',
        actor: attestation.name,
        summary: `Recorded ${attestation.role} attestation (${attestation.status}): ${attestation.note}`,
        metadata: { attestationId: attestation.id },
      });
    },
    [appendLedgerEvent]
  );

  const toggleBlockingFlag = useCallback(
    async (claimId: string, flag: BlockingFlag) => {
      let added = false;
      setRawClaims((prev) =>
        prev.map((c) => {
          if (c.id !== claimId) return c;
          const exists = c.blockingFlags.includes(flag);
          added = !exists;
          const nextFlags = exists
            ? c.blockingFlags.filter((f) => f !== flag)
            : [...c.blockingFlags, flag];
          return { ...c, blockingFlags: nextFlags };
        })
      );
      await appendLedgerEvent(claimId, {
        eventType: 'BLOCK_FLAG_UPDATED',
        actor: 'Officer Desk',
        summary: `${added ? 'Applied' : 'Cleared'} blocking flag '${flag}'`,
        metadata: { flag, active: added },
      });
    },
    [appendLedgerEvent]
  );

  const addFieldClaim = useCallback(async (newClaim: SyntheticClaim) => {
    setRawClaims((prev) => [newClaim, ...prev]);
    const chain = await buildInitialLedgerForClaim(newClaim);
    const check = await verifyChain(chain);
    setLedgers((prev) => ({ ...prev, [newClaim.id]: chain }));
    setVerifications((prev) => ({ ...prev, [newClaim.id]: check }));
    setSelectedClaimId(newClaim.id);
  }, []);

  const tamperClaimLedger = useCallback(
    async (claimId: string, rowIndex: number, summaryPatch: string) => {
      const current = ledgers[claimId] ?? [];
      if (!current[rowIndex]) return;
      const tampered = tamperRow(current, rowIndex, { summary: summaryPatch });
      const check = await verifyChain(tampered);
      setLedgers((prev) => ({ ...prev, [claimId]: tampered }));
      setVerifications((prev) => ({ ...prev, [claimId]: check }));
    },
    [ledgers]
  );

  const restoreClaimLedger = useCallback(
    async (claimId: string) => {
      const claim = rawClaims.find((c) => c.id === claimId);
      if (!claim) return;
      const clean = await buildInitialLedgerForClaim(claim);
      const check = await verifyChain(clean);
      setLedgers((prev) => ({ ...prev, [claimId]: clean }));
      setVerifications((prev) => ({ ...prev, [claimId]: check }));
    },
    [rawClaims]
  );

  const registerInvites = useCallback((newInvites: WitnessInvite[]) => {
    setInvites((prev) => [...newInvites, ...prev]);
    if (newInvites.length > 0) {
      setActiveInviteCode(newInvites[0].code);
    }
  }, []);

  const consumeInvite = useCallback(
    async (
      code: string,
      attestation: Omit<AttestationRecord, 'id' | 'timestamp' | 'role' | 'status'>
    ): Promise<
      | { ok: true; claimId: string }
      | { ok: false; reason: 'invalid' | 'already_used' | 'separation_of_duties' }
    > => {
      const target = invites.find((inv) => inv.code === code.trim());
      if (!target) return { ok: false, reason: 'invalid' };
      if (target.consumed) return { ok: false, reason: 'already_used' };

      const normName = attestation.name.trim().toLowerCase();
      if (
        normName === target.claimantLabel.trim().toLowerCase() ||
        (target.role === 'officer' &&
          target.volunteerName &&
          normName === target.volunteerName.trim().toLowerCase())
      ) {
        return { ok: false, reason: 'separation_of_duties' };
      }

      setInvites((prev) =>
        prev.map((inv) =>
          inv.id === target.id
            ? { ...inv, consumed: true, consumedAt: new Date().toISOString() }
            : inv
        )
      );

      await addAttestation(target.claimId, {
        id: `ATT-${Date.now()}`,
        role: target.role,
        name: attestation.name,
        maskedPhone: attestation.maskedPhone,
        timestamp: new Date().toISOString(),
        status: 'verified',
        note: attestation.note,
      });

      return { ok: true, claimId: target.claimId };
    },
    [invites, addAttestation]
  );

  const value: AppContextValue = {
    claims,
    selectedClaimId,
    selectedClaim,
    setSelectedClaimId,
    activeRoute,
    setActiveRoute,
    language,
    setLanguage,
    fontScale,
    setFontScale,
    customWeights,
    setCustomWeights,
    resetWeights,
    ledgers,
    verifications,
    ledgersReady,
    demoOpen,
    setDemoOpen,
    metricsOpen,
    setMetricsOpen,
    updateEvidence,
    addAttestation,
    toggleBlockingFlag,
    addFieldClaim,
    appendLedgerEvent,
    tamperClaimLedger,
    restoreClaimLedger,
    invites,
    activeInviteCode,
    setActiveInviteCode,
    registerInvites,
    consumeInvite,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
